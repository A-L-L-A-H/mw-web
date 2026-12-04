import { z } from 'zod';
import type { Context, Hono } from 'hono';
import { authMiddleware, requirePermission } from '../middleware/auth';
import type { PocketBasePersistencePort } from '@allah-com/persistence-pocketbase';
import { ROLE_PERMISSIONS } from '@allah-com/authorization';
import {
  buildDocumentRevision,
  createPublicId,
  documentRevisionState,
  parseDocumentContent,
  parsePublicId,
  renderDocument,
  transitionKnowledgeDocument,
  type KnowledgeDocumentStatus,
  type PublicId,
} from '@allah-com/domain';
import { renderEpub } from '@allah-com/domain/server/epub';

const documentCreateSchema = z.object({
  publicId: z.string().uuid().optional(),
  locale: z.enum(['id', 'en', 'ar']),
  title: z.string().min(1).max(500),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/),
  content: z.any(), // TipTap JSON
  format: z.enum(['markdown', 'html', 'plain']).default('markdown'),
  status: z.enum(['draft', 'review', 'published', 'archived']).default('draft'),
  authorPublicId: z.string().optional(),
  publishedAt: z.string().datetime().optional(),
  tags: z.array(z.string()).optional(),
});

const documentUpdateSchema = documentCreateSchema.partial().omit({ publicId: true });

const documentListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.string().optional(),
  locale: z.enum(['id', 'en', 'ar']).optional(),
  status: z.enum(['draft', 'review', 'published', 'archived']).optional(),
  authorPublicId: z.string().optional(),
});

const workflowActionSchema = z.object({
  action: z.enum(['submit_review', 'approve', 'reject', 'schedule', 'publish', 'archive']),
  scheduledAt: z.string().datetime().optional(),
  reviewNote: z.string().min(1).max(1000).optional(),
  reviewAssignee: z.string().optional(),
});

const exportFormatSchema = z.enum(['pdf', 'md', 'html', 'epub']).default('md');

const scheduleBodySchema = z.object({
  publishAt: z.string().datetime(),
  action: z.enum(['publish', 'unpublish', 'archive']).default('publish'),
});

type WorkflowResult = {
  readonly action: string;
  readonly documentId: string;
  readonly status: KnowledgeDocumentStatus;
  readonly notification: { readonly event: string; readonly publicId: string };
  readonly scheduled?: { readonly publicId: string; readonly scheduledAt: string };
};

type AuthenticatedContext = { readonly userId?: string };

const workflowTransitions: Readonly<Record<string, readonly string[]>> = {
  draft: ['review', 'archived'],
  review: ['draft', 'published', 'archived'],
  published: ['archived', 'review'],
  archived: ['draft', 'review'],
};

function isTransitionAllowed(from: string, to: string): boolean {
  return workflowTransitions[from]?.includes(to) ?? false;
}

function actorId(c: { get: (key: string) => unknown }): string {
  const auth = c.get('auth') as AuthenticatedContext | undefined;
  return auth?.userId ?? 'system';
}

function parsePublicIdSafe(value: string) {
  try {
    return parsePublicId(value);
  } catch {
    return null;
  }
}

function publicActorId(c: { get: (key: string) => unknown }): ReturnType<typeof createPublicId> {
  return parsePublicIdSafe(actorId(c)) ?? createPublicId();
}

function documentFromRecord(record: Record<string, unknown>): Parameters<typeof transitionKnowledgeDocument>[0] {
  // Persistence rows use PocketBase snake_case fields; domain logic and revision
  // creation require the camelCase KnowledgeDocument contract.
  const tags = record.tags;
  let parsedTags: readonly string[] = [];
  if (Array.isArray(tags)) {
    parsedTags = tags.filter((tag): tag is string => typeof tag === 'string');
  } else if (typeof tags === 'string') {
    try {
      const decoded: unknown = JSON.parse(tags);
      if (Array.isArray(decoded)) parsedTags = decoded.filter((tag): tag is string => typeof tag === 'string');
    } catch {
      parsedTags = [];
    }
  }
  return {
    publicId: (record.public_id ?? record.publicId ?? '') as PublicId,
    locale: record.locale as Parameters<typeof transitionKnowledgeDocument>[0]['locale'],
    title: String(record.title ?? ''),
    slug: String(record.slug ?? ''),
    content: typeof record.content === 'string' ? record.content : JSON.stringify(record.content ?? ''),
    format: record.format as Parameters<typeof transitionKnowledgeDocument>[0]['format'],
    status: record.status as KnowledgeDocumentStatus,
    authorPublicId: (record.author_public_id ?? record.authorPublicId ?? '') as PublicId,
    publishedAt: typeof (record.published_at ?? record.publishedAt) === 'string' ? String(record.published_at ?? record.publishedAt) : null,
    tags: parsedTags,
    createdAt: String(record.created_at ?? record.createdAt ?? ''),
    updatedAt: String(record.updated_at ?? record.updatedAt ?? ''),
  };
}

async function notifyStatusChange(
  persistence: PocketBasePersistencePort,
  c: { get: (key: string) => unknown },
  publicId: string,
  event: 'submitted' | 'approved' | 'rejected' | 'scheduled' | 'published' | 'archived',
  rationale: string,
) {
  return persistence.documentNotification.createForDocument({
    publicId: createPublicId(),
    documentPublicId: publicId,
    event,
    message: rationale,
    actorPublicId: publicActorId(c),
  });
}

/**
 * Shared workflow transition. Permissions are enforced by route middleware;
 * this helper owns document state, revision snapshots, and in-app notifications.
 */
async function applyWorkflowAction(
  c: Context,
  persistence: PocketBasePersistencePort,
  publicId: string,
  next: KnowledgeDocumentStatus | null,
  event: 'submitted' | 'approved' | 'rejected' | 'scheduled' | 'published' | 'archived',
  rationale: string,
): Promise<WorkflowResult | null | Response> {
  const repository = persistence.repositories.documents!;
  const record = await repository.findByPublicId(publicId);
  if (!record) return null;

  const actor = publicActorId(c);
  const current = documentFromRecord(record);
  if (next !== null && !isTransitionAllowed(current.status, next)) {
    return c.json({ error: `invalid transition ${current.status} -> ${next}`, code: 'INVALID_TRANSITION' }, 409);
  }
  if (next !== null) {
    const moved = transitionKnowledgeDocument(current, next);
    const patch: Record<string, unknown> = {
      status: moved.status,
      updated_at: moved.updatedAt,
      ...(next === 'published' ? { published_at: new Date().toISOString() } : {}),
    };
    await repository.update(publicId, patch);
    await persistence.documentRevision.create(
      buildDocumentRevision(current, { ...moved, ...(next === 'published' ? { publishedAt: patch.published_at as string } : {}) }, actor, rationale),
    );
  }

  const notification = await notifyStatusChange(persistence, c, publicId, event, rationale);
  return {
    action: event,
    documentId: publicId,
    status: next ?? current.status,
    notification: { event, publicId: notification.publicId },
  };
}

export function registerDocumentRoutes(
  app: Hono,
  getPersistence: () => Promise<PocketBasePersistencePort>,
  authOptions: { adapter: any; cookieName: string; userRoles: (userId: string) => Promise<readonly string[]> },
) {
  const auth = authMiddleware(authOptions);

  app.get('/v1/documents', auth, async (c) => {
    const persistence = await getPersistence();
    const parsed = documentListQuerySchema.parse(c.req.query());
    const query = {
      limit: parsed.limit,
      ...(parsed.cursor !== undefined ? { cursor: parsed.cursor } : {}),
      ...(parsed.locale !== undefined ? { locale: parsed.locale } : {}),
      ...(parsed.status !== undefined ? { status: parsed.status } : {}),
      ...(parsed.authorPublicId !== undefined ? { filter: `author_public_id = "${parsed.authorPublicId}"` } : {}),
    };
    const page = await persistence.repositories.documents!.list(query);
    return c.json(page);
  });

  app.get('/v1/documents/:publicId', auth, async (c) => {
    const persistence = await getPersistence();
    const publicId = c.req.param('publicId');
    const doc = await persistence.repositories.documents!.findByPublicId(publicId);
    if (!doc) return c.json({ error: 'not found' }, 404);
    return c.json(doc);
  });

  app.post(
    '/v1/documents',
    auth,
    requirePermission('knowledge.document.create', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const body = documentCreateSchema.parse(await c.req.json());
      const auth = c.get('auth') as { userId?: string } | undefined;
      const publicId = body.publicId ?? crypto.randomUUID();
      const created = await persistence.repositories.documents!.create(publicId, {
        ...body,
        author_public_id: body.authorPublicId ?? auth?.userId ?? 'system',
      });
      return c.json(created, 201);
    },
  );

  app.patch(
    '/v1/documents/:publicId',
    auth,
    requirePermission('knowledge.document.update', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const body = documentUpdateSchema.parse(await c.req.json());
      const updated = await persistence.repositories.documents!.update(publicId, body);
      return c.json(updated);
    },
  );

  app.delete(
    '/v1/documents/:publicId',
    auth,
    requirePermission('knowledge.document.delete', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      await persistence.repositories.documents!.delete(publicId);
      return c.json({ ok: true });
    },
  );

  // Publishing workflow endpoints. Dedicated action routes are the public
  // contract; the generic /workflow route maps the same actions for clients
  // that prefer a single endpoint.
  const submitReview = async (c: any, body: { reviewNote?: string | undefined; reviewAssignee?: string | undefined }) => {
    const persistence = await getPersistence();
    const result = await applyWorkflowAction(
      c,
      persistence,
      c.req.param('publicId'),
      'review',
      'submitted',
      body.reviewNote ?? (body.reviewAssignee ? `Submitted for review to ${body.reviewAssignee}` : 'Submitted for review'),
    );
    if (!result) return c.json({ error: 'not found' }, 404);
    if (result instanceof Response) return result;
    return c.json(result);
  };

  const approve = async (c: any, body: { reviewNote?: string | undefined }) => {
    const persistence = await getPersistence();
    const result = await applyWorkflowAction(c, persistence, c.req.param('publicId'), 'published', 'approved', body.reviewNote ?? 'Approved for publication');
    if (!result) return c.json({ error: 'not found' }, 404);
    if (result instanceof Response) return result;
    return c.json(result);
  };

  const reject = async (c: any, body: { reviewNote?: string | undefined }) => {
    const persistence = await getPersistence();
    const result = await applyWorkflowAction(c, persistence, c.req.param('publicId'), 'draft', 'rejected', body.reviewNote ?? 'Review rejected');
    if (!result) return c.json({ error: 'not found' }, 404);
    if (result instanceof Response) return result;
    return c.json(result);
  };

  const schedulePublishing = async (c: any, body: { publishAt: string; action?: 'publish' | 'unpublish' | 'archive' | undefined }) => {
    const persistence = await getPersistence();
    const publicId = c.req.param('publicId');
    const record = await persistence.repositories.documents!.findByPublicId(publicId);
    if (!record) return c.json({ error: 'not found' }, 404);

    const scheduled = await persistence.scheduledPublishing.createForDocument({
      publicId: createPublicId(),
      locale: (record as Record<string, unknown>).locale as Parameters<typeof persistence.scheduledPublishing.createForDocument>[0]['locale'],
      targetPublicId: publicId as Parameters<typeof persistence.scheduledPublishing.createForDocument>[0]['targetPublicId'],
      action: body.action ?? 'publish',
      scheduledAt: body.publishAt,
      createdBy: publicActorId(c),
    });
    await notifyStatusChange(persistence, c, publicId, 'scheduled', `Scheduled ${body.action ?? 'publish'} for ${body.publishAt}`);
    return c.json({
      action: 'scheduled',
      documentId: publicId,
      status: record.status,
      scheduled: { publicId: scheduled.publicId, scheduledAt: body.publishAt, action: body.action ?? 'publish' },
      notification: { event: 'scheduled', publicId: (await persistence.documentNotification.listForDocument(publicId))[0]?.publicId ?? '' },
    });
  };

  const publish = async (c: any, body: { reviewNote?: string | undefined }) => {
    const persistence = await getPersistence();
    const result = await applyWorkflowAction(c, persistence, c.req.param('publicId'), 'published', 'published', body.reviewNote ?? 'Published');
    if (!result) return c.json({ error: 'not found' }, 404);
    if (result instanceof Response) return result;
    return c.json(result);
  };

  const archive = async (c: any, body: { reviewNote?: string | undefined }) => {
    const persistence = await getPersistence();
    const result = await applyWorkflowAction(c, persistence, c.req.param('publicId'), 'archived', 'archived', body.reviewNote ?? 'Archived');
    if (!result) return c.json({ error: 'not found' }, 404);
    if (result instanceof Response) return result;
    return c.json(result);
  };

  const workflowHandlers = {
    submit_review: { permission: 'knowledge.document.update' as const, handler: submitReview },
    approve: { permission: 'knowledge.document.publish' as const, handler: approve },
    reject: { permission: 'knowledge.document.workflow' as const, handler: reject },
    schedule: { permission: 'knowledge.document.workflow' as const, handler: schedulePublishing },
    publish: { permission: 'knowledge.document.publish' as const, handler: publish },
    archive: { permission: 'knowledge.document.workflow' as const, handler: archive },
  };

  app.post('/v1/documents/:publicId/workflow', auth, async (c) => {
    const body = workflowActionSchema.parse(await c.req.json());
    if (body.action === 'schedule' && !body.scheduledAt) return c.json({ error: 'scheduledAt is required for schedule' }, 400);
    const selected = workflowHandlers[body.action];
    if (!selected) return c.json({ error: 'unsupported workflow action' }, 400);
    const payload = {
      ...(body.reviewNote !== undefined ? { reviewNote: body.reviewNote } : {}),
      ...(body.reviewAssignee !== undefined ? { reviewAssignee: body.reviewAssignee } : {}),
      ...(body.scheduledAt !== undefined ? { publishAt: body.scheduledAt, action: 'publish' as const } : {}),
    };
    return requirePermission(selected.permission, authOptions)(c, async () => selected.handler(c, payload as never));
  });

  app.post('/v1/documents/:publicId/submit-review', auth, requirePermission('knowledge.document.update', authOptions), async (c) => {
    const body = z.object({ reviewNote: z.string().min(1).max(1000).optional(), reviewAssignee: z.string().optional() }).parse(await c.req.json().catch(() => ({})));
    return submitReview(c, body);
  });
  app.post('/v1/documents/:publicId/approve', auth, requirePermission('knowledge.document.publish', authOptions), async (c) => {
    const body = z.object({ reviewNote: z.string().min(1).max(1000).optional() }).parse(await c.req.json().catch(() => ({})));
    return approve(c, body);
  });
  app.post('/v1/documents/:publicId/reject', auth, requirePermission('knowledge.document.workflow', authOptions), async (c) => {
    const body = z.object({ reviewNote: z.string().min(1).max(1000).optional() }).parse(await c.req.json().catch(() => ({})));
    return reject(c, body);
  });
  app.post('/v1/documents/:publicId/schedule', auth, requirePermission('knowledge.document.workflow', authOptions), async (c) => {
    const body = scheduleBodySchema.parse(await c.req.json());
    return schedulePublishing(c, body);
  });
  app.post('/v1/documents/:publicId/publish', auth, requirePermission('knowledge.document.publish', authOptions), async (c) => {
    const body = z.object({ reviewNote: z.string().min(1).max(1000).optional() }).parse(await c.req.json().catch(() => ({})));
    return publish(c, body);
  });
  app.post('/v1/documents/:publicId/archive', auth, requirePermission('knowledge.document.workflow', authOptions), async (c) => {
    const body = z.object({ reviewNote: z.string().min(1).max(1000).optional() }).parse(await c.req.json().catch(() => ({})));
    return archive(c, body);
  });

  app.get('/v1/documents/:publicId/schedule', auth, async (c) => {
    const persistence = await getPersistence();
    const publicId = c.req.param('publicId');
    const page = await persistence.scheduledPublishing.list({ filter: `target_public_id = "${publicId}"`, limit: 100 });
    return c.json({ items: page.items, nextCursor: page.nextCursor });
  });

  app.get('/v1/documents/:publicId/notifications', auth, async (c) => {
    const persistence = await getPersistence();
    const items = await persistence.documentNotification.listForDocument(c.req.param('publicId'));
    return c.json({ items, nextCursor: null });
  });

  // Rollback to a saved revision. Restores the revision snapshot, records an
  // executed publication_rollback entry, and appends a new revision so the
  // history remains a complete audit trail.
  app.post(
    '/v1/documents/:publicId/rollback',
    auth,
    requirePermission('knowledge.document.publish', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const body = z
        .object({
          targetVersion: z.number().int().min(1),
          reason: z.string().min(1).max(500).optional(),
        })
        .parse(await c.req.json());

      const record = await persistence.repositories.documents!.findByPublicId(publicId);
      if (!record) return c.json({ error: 'not found' }, 404);

      const revisions = await persistence.documentRevision.findByDocument(publicId);
      const target = revisions.find((revision) => revision.version === body.targetVersion);
      if (!target) return c.json({ error: 'revision not found' }, 404);

      const snapshot = target.newState;
      if (typeof snapshot.content !== 'string' && snapshot.content === undefined) {
        return c.json({ error: 'revision has no content snapshot' }, 422);
      }

      const actor = publicActorId(c);
      const restoredAt = new Date().toISOString();
      const document = documentFromRecord(record);
      const patch: Record<string, unknown> = {
        ...documentRevisionState(document),
        ...(typeof snapshot.title === 'string' ? { title: snapshot.title } : {}),
        ...(snapshot.content !== undefined ? { content: snapshot.content } : {}),
        ...(typeof snapshot.format === 'string' ? { format: snapshot.format } : {}),
        ...(Array.isArray(snapshot.tags) ? { tags: snapshot.tags } : {}),
        status: 'published',
        published_at: restoredAt,
        updated_at: restoredAt,
      };
      await persistence.repositories.documents!.update(publicId, patch);

      const restored = {
        ...document,
        ...patch,
        status: 'published' as const,
        publishedAt: restoredAt,
        updatedAt: restoredAt,
      };
      const rationale = body.reason ?? `Rolled back to version ${body.targetVersion}`;
      await persistence.documentRevision.create(
        buildDocumentRevision(document, restored, actor, rationale),
      );
      const rollback = await persistence.publicationRollback.createForDocument({
        publicId: createPublicId(),
        locale: document.locale,
        targetPublicId: publicId as Parameters<typeof persistence.publicationRollback.createForDocument>[0]['targetPublicId'],
        rollbackToVersion: body.targetVersion,
        reason: rationale,
        initiatedBy: actor,
      });

      return c.json({
        rolledBack: true,
        documentId: publicId,
        targetVersion: body.targetVersion,
        status: 'published',
        rollback: rollback.entity,
      });
    },
  );

  // Revision history endpoints
  app.get(
    '/v1/documents/:publicId/revisions',
    auth,
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');

      const doc = await persistence.repositories.documents!.findByPublicId(publicId);
      if (!doc) return c.json({ error: 'not found' }, 404);

      const revisions = await persistence.documentRevision.findByDocument(publicId);
      return c.json({ items: revisions, nextCursor: null });
    },
  );

  app.get(
    '/v1/documents/:publicId/revisions/:revisionId',
    auth,
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const revisionId = c.req.param('revisionId');

      const revision = await persistence.documentRevision.findByPublicId(revisionId);
      if (!revision) return c.json({ error: 'not found' }, 404);
      if (revision.documentPublicId !== publicId) {
        return c.json({ error: 'not found' }, 404);
      }

      return c.json(revision);
    },
  );

  app.post(
    '/v1/documents/:publicId/revisions',
    auth,
    requirePermission('knowledge.document.update', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');

      const doc = await persistence.repositories.documents!.findByPublicId(publicId);
      if (!doc) return c.json({ error: 'not found' }, 404);

      const body = z
        .object({
          previousState: z.record(z.unknown()).optional().nullable(),
          newState: z.record(z.unknown()),
          rationale: z.string().optional(),
        })
        .parse(await c.req.json());

      const auth = c.get('auth') as { userId?: string } | undefined;

      const revision = await persistence.documentRevision.create({
        documentPublicId: parsePublicId(publicId),
        previousState: body.previousState ?? null,
        newState: body.newState,
        rationale: body.rationale ?? null,
        actorPublicId: auth?.userId ? parsePublicId(auth.userId) : createPublicId(),
        createdAt: new Date().toISOString(),
      });

      return c.json(revision, 201);
    },
  );

  // Export endpoint (G.8): Markdown, HTML, and EPUB. PDF is intentionally unsupported.
  const exportDocumentSchema = z.object({
    title: z.string(),
    locale: z.string(),
    content: z.string(),
    status: z.enum(['draft', 'review', 'published', 'archived']),
    public_id: z.string(),
  });
  app.get(
    '/v1/documents/:publicId/export',
    auth,
    requirePermission('knowledge.read', authOptions),
    async (c) => {
      const parsedFormat = exportFormatSchema.safeParse(c.req.query('format') ?? undefined);
      if (!parsedFormat.success) {
        return c.json({ error: 'invalid format', code: 'INVALID_EXPORT_FORMAT' }, 400);
      }
      const format = parsedFormat.data;
      if (format === 'pdf') {
        return c.json(
          { error: 'PDF export is not supported for multilingual content', code: 'UNSUPPORTED_EXPORT_FORMAT' },
          501,
        );
      }

      const authContext = c.get('auth');
      const roles = authContext ? await authOptions.userRoles(authContext.userId) : [];
      const hasWorkflowPermission = roles.some((role) =>
        ROLE_PERMISSIONS[role]?.includes('knowledge.document.workflow'),
      );

      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const rawDoc = await persistence.repositories.documents!.findByPublicId(publicId);
      if (!rawDoc) return c.json({ error: 'not found' }, 404);
      const parsedDoc = exportDocumentSchema.safeParse(rawDoc);
      if (!parsedDoc.success) {
        return c.json({ error: 'invalid stored document' }, 500);
      }
      const doc = parsedDoc.data;
      if (!hasWorkflowPermission && doc.status !== 'published') {
        return c.json({ error: 'not found' }, 404);
      }

      const meta = {
        title: doc.title,
        locale: doc.locale,
        identifier: doc.public_id,
      };
      const parsedContent = parseDocumentContent(doc.content);

      const safeFilename = doc.title.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100) || 'document';
      const encodedFilename = encodeURIComponent(doc.title);
      const disposition = `attachment; filename="${safeFilename}.${format}"; filename*=UTF-8''${encodedFilename}.${format}`;

      if (format === 'epub') {
        // EPUB packaging depends on node:zlib, so it is imported from the
        // server-only subpath instead of the browser-safe domain barrel.
        const bytes = renderEpub(parsedContent, meta);
        c.header('Content-Type', 'application/epub+zip');
        c.header('Content-Disposition', disposition);
        return c.body(bytes.buffer as ArrayBuffer);
      }

      const rendered = renderDocument(parsedContent, format, meta);
      c.header('Content-Type', format === 'html' ? 'text/html; charset=utf-8' : 'text/markdown; charset=utf-8');
      c.header('Content-Disposition', disposition);
      return c.body(rendered);
    },
  );
}