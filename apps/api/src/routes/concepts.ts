import { z } from 'zod';
import type { Hono } from 'hono';
import { authMiddleware, requirePermission } from '../middleware/auth';
import type { AuthContext } from '../middleware/auth';
import type { PersistencePort } from '@allah-com/ports';

const conceptCreateSchema = z.object({
  publicId: z.string().uuid().optional(),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/),
  locale: z.enum(['id', 'en', 'ar']),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  labels: z.record(z.string()).default({}),
  summary: z.record(z.string()).optional(),
  ontologyId: z.string().uuid().optional(),
});

const conceptUpdateSchema = conceptCreateSchema.partial().omit({ publicId: true });

const conceptListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.string().optional(),
  locale: z.enum(['id', 'en', 'ar']).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  ontologyId: z.string().uuid().optional(),
});

export function registerConceptRoutes(
  app: Hono,
  getPersistence: () => Promise<PersistencePort>,
  authOptions: { adapter: any; cookieName: string },
) {
  const auth = authMiddleware(authOptions);

  app.get('/v1/concepts', auth, async (c) => {
    const persistence = await getPersistence();
    const parsed = conceptListQuerySchema.parse(c.req.query());
    const query = {
      limit: parsed.limit,
      ...(parsed.cursor !== undefined ? { cursor: parsed.cursor } : {}),
      ...(parsed.locale !== undefined ? { locale: parsed.locale } : {}),
      ...(parsed.status !== undefined ? { status: parsed.status } : {}),
      ...(parsed.ontologyId !== undefined ? { filter: `ontologyId = "${parsed.ontologyId}"` } : {}),
    };
    const page = await persistence.repositories.concepts.list(query);
    return c.json(page);
  });

  app.get('/v1/concepts/:publicId', auth, async (c) => {
    const persistence = await getPersistence();
    const publicId = c.req.param('publicId');
    const concept = await persistence.repositories.concepts.findByPublicId(publicId);
    if (!concept) return c.json({ error: 'not found' }, 404);
    return c.json(concept);
  });

  app.post(
    '/v1/concepts',
    auth,
    requirePermission('ontology.concept.create', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const body = conceptCreateSchema.parse(await c.req.json());
      const publicId = body.publicId ?? crypto.randomUUID();
      const created = await persistence.repositories.concepts.create(publicId, body);
      return c.json(created, 201);
    },
  );

  app.patch(
    '/v1/concepts/:publicId',
    auth,
    requirePermission('ontology.concept.update', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const body = conceptUpdateSchema.parse(await c.req.json());
      const updated = await persistence.repositories.concepts.update(publicId, body);
      return c.json(updated);
    },
  );

  app.delete(
    '/v1/concepts/:publicId',
    auth,
    requirePermission('ontology.concept.delete', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      await persistence.repositories.concepts.delete(publicId);
      return c.json({ ok: true });
    },
  );
}