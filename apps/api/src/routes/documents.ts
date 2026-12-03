import { z } from 'zod';
import type { Hono } from 'hono';
import { authMiddleware, requirePermission, requireRole } from '../middleware/auth';
import type { PocketBasePersistencePort } from '@allah-com/persistence-pocketbase';
import { parsePublicId, createPublicId } from '@allah-com/domain';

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
  reviewNote: z.string().optional(),
});

export function registerDocumentRoutes(
  app: Hono,
  getPersistence: () => Promise<PocketBasePersistencePort>,
  authOptions: { adapter: any; cookieName: string },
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

  // Publishing workflow endpoints
  app.post(
    '/v1/documents/:publicId/workflow',
    auth,
    requirePermission('knowledge.document.workflow', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const body = workflowActionSchema.parse(await c.req.json());

      const doc = await persistence.repositories.documents!.findByPublicId(publicId);
      if (!doc) return c.json({ error: 'not found' }, 404);

      // TODO: Implement actual workflow logic
      // This requires integration with the publishing workflow from Phase G
      // For now, return the action requested
      return c.json({ action: body.action, documentId: publicId, status: 'queued' });
    },
  );

  // Scheduled publishing (requires EDITOR or ADMIN)
  app.post(
    '/v1/documents/:publicId/schedule',
    auth,
    requireRole('EDITOR', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const body = z.object({ publishAt: z.string().datetime(), action: z.enum(['publish', 'unpublish', 'archive']) }).parse(await c.req.json());

      const doc = await persistence.repositories.documents!.findByPublicId(publicId);
      if (!doc) return c.json({ error: 'not found' }, 404);

      // Create scheduled_publishing record
      // TODO: Implement when Phase G.5 lands
      return c.json({ scheduled: true, documentId: publicId, ...body });
    },
  );

  // Rollback to revision (requires EDITOR or ADMIN)
  app.post(
    '/v1/documents/:publicId/rollback',
    auth,
    requireRole('EDITOR', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const body = z.object({ targetVersion: z.number().int().min(1) }).parse(await c.req.json());

      const doc = await persistence.repositories.documents!.findByPublicId(publicId);
      if (!doc) return c.json({ error: 'not found' }, 404);

      // Create publication_rollback record and restore from document_revisions
      // TODO: Implement when Phase G.6 lands
      return c.json({ rolledBack: true, documentId: publicId, targetVersion: body.targetVersion });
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

  // Export endpoint
  app.get(
    '/v1/documents/:publicId/export',
    auth,
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const format = c.req.query('format') as 'pdf' | 'md' | 'html' | 'epub' | undefined;

      const doc = await persistence.repositories.documents!.findByPublicId(publicId);
      if (!doc) return c.json({ error: 'not found' }, 404);

      // TODO: Implement export when Phase G.8 lands
      return c.json({ format: format ?? 'md', documentId: publicId, content: 'TODO: implement export' });
    },
  );
}