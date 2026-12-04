import { z } from 'zod';
import type { Hono } from 'hono';
import { authMiddleware, requirePermission } from '../middleware/auth';
import type { PocketBasePersistencePort } from '@allah-com/persistence-pocketbase';
import { ROLE_PERMISSIONS } from '@allah-com/authorization';

const searchQuerySchema = z.object({
  q: z.string().min(1).max(500),
  locale: z.enum(['id', 'en', 'ar']).optional(),
  type: z.string().optional(),
  ontology: z.string().optional(),
  status: z.enum(['draft', 'review', 'published', 'archived']).optional(),
  author: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(20),
  cursor: z.string().optional(),
});

const suggestQuerySchema = z.object({
  q: z.string().min(1).max(100),
  locale: z.enum(['id', 'en', 'ar']).optional(),
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

export function registerSearchRoutes(
  app: Hono,
  getPersistence: () => Promise<PocketBasePersistencePort>,
  authOptions: { adapter: any; cookieName: string; userRoles: (userId: string) => Promise<readonly string[]> },
) {
  const auth = authMiddleware(authOptions);

  app.get('/v1/search', auth, requirePermission('knowledge.read', authOptions), async (c) => {
    const persistence = await getPersistence();
    const rawQuery = c.req.query();
    const parsed = searchQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      return c.json({ error: 'invalid query', details: parsed.error.flatten() }, 400);
    }

    const authContext = c.get('auth');
    const roles = authContext ? await authOptions.userRoles(authContext.userId) : [];
    const hasWorkflowPermission = roles.some((role) => ROLE_PERMISSIONS[role]?.includes('knowledge.document.workflow'));

    const p = parsed.data;
    if (p.type && p.type !== 'document') {
      return c.json({ error: 'unsupported search type', code: 'UNSUPPORTED_SEARCH_FILTER' }, 400);
    }
    if (p.ontology) {
      return c.json({ error: 'unsupported ontology filter', code: 'UNSUPPORTED_SEARCH_FILTER' }, 400);
    }

    const request: Parameters<typeof persistence.search.search>[0] = {
      query: p.q,
      locale: p.locale ?? 'en',
      limit: p.limit,
      ...(p.cursor ? { cursor: p.cursor } : {}),
      includeUnpublished: hasWorkflowPermission,
      filters: {
        ...(p.type ? { type: p.type } : {}),
        ...(p.ontology ? { ontology: p.ontology } : {}),
        ...(p.status ? { status: p.status } : {}),
        ...(p.author ? { author: p.author } : {}),
      },
    };

    const result = await persistence.search.search(request);

    // Return standard envelope matching Phase D: { data, meta }
    return c.json({
      data: result.items,
      meta: {
        nextCursor: result.nextCursor,
        totalCount: result.totalCount,
      },
    });
  });

  // H.4: Typeahead / autocomplete endpoint
  app.get('/v1/search/suggest', auth, requirePermission('knowledge.read', authOptions), async (c) => {
    const persistence = await getPersistence();
    const rawQuery = c.req.query();
    const parsed = suggestQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      return c.json({ error: 'invalid query', details: parsed.error.flatten() }, 400);
    }

    const p = parsed.data;
    const request: Parameters<typeof persistence.search.search>[0] = {
      query: p.q,
      locale: p.locale ?? 'en',
      limit: p.limit,
      includeUnpublished: false,
      filters: {},
    };

    const result = await persistence.search.search(request);

    // Return lightweight suggestions for typeahead
    const suggestions = result.items.map((item) => ({
      id: item.publicId,
      title: item.title,
      type: item.type,
      locale: item.locale,
    }));

    return c.json({ suggestions });
  });
}