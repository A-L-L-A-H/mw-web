import { z } from 'zod';
import type { Hono } from 'hono';
import { authMiddleware, requirePermission } from '../middleware/auth';
import type { PersistencePort } from '@allah-com/ports';
import type { PocketBasePersistencePort } from '@allah-com/persistence-pocketbase';

const ontologyCreateSchema = z.object({
  publicId: z.string().uuid().optional(),
  locale: z.enum(['id', 'en', 'ar']),
  title: z.string().min(1).max(500),
  description: z.string().optional(),
});

const ontologyUpdateSchema = ontologyCreateSchema.partial().omit({ publicId: true });

const ontologyListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.string().optional(),
  locale: z.enum(['id', 'en', 'ar']).optional(),
});

const graphQuerySchema = z.object({
  depth: z.coerce.number().int().min(0).max(5).default(2),
});

export function registerOntologyRoutes(
  app: Hono,
  getPersistence: () => Promise<PocketBasePersistencePort>,
  authOptions: { adapter: any; cookieName: string },
) {
  const auth = authMiddleware(authOptions);

  app.get('/v1/ontologies', auth, async (c) => {
    const persistence = await getPersistence();
    const parsed = ontologyListQuerySchema.parse(c.req.query());
    const query = {
      limit: parsed.limit,
      ...(parsed.cursor !== undefined ? { cursor: parsed.cursor } : {}),
      ...(parsed.locale !== undefined ? { locale: parsed.locale } : {}),
    };
    const page = await persistence.repositories.ontologies.list(query);
    return c.json(page);
  });

  app.get('/v1/ontologies/:publicId', auth, async (c) => {
    const persistence = await getPersistence();
    const publicId = c.req.param('publicId');
    const ontology = await persistence.repositories.ontologies.findByPublicId(publicId);
    if (!ontology) return c.json({ error: 'not found' }, 404);
    return c.json(ontology);
  });

  app.post(
    '/v1/ontologies',
    auth,
    requirePermission('ontology.create', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const body = ontologyCreateSchema.parse(await c.req.json());
      const publicId = body.publicId ?? crypto.randomUUID();
      const created = await persistence.repositories.ontologies.create(publicId, body);
      return c.json(created, 201);
    },
  );

  app.patch(
    '/v1/ontologies/:publicId',
    auth,
    requirePermission('ontology.update', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const body = ontologyUpdateSchema.parse(await c.req.json());
      const updated = await persistence.repositories.ontologies.update(publicId, body);
      return c.json(updated);
    },
  );

  app.delete(
    '/v1/ontologies/:publicId',
    auth,
    requirePermission('ontology.delete', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      await persistence.repositories.ontologies.delete(publicId);
      return c.json({ ok: true });
    },
  );

  // Graph endpoint for visualization
  app.get('/v1/ontologies/:publicId/graph', auth, async (c) => {
    const persistence = await getPersistence();
    const publicId = c.req.param('publicId');
    const query = graphQuerySchema.parse(c.req.query());

    const ontology = await persistence.repositories.ontologies.findByPublicId(publicId);
    if (!ontology) return c.json({ error: 'not found' }, 404);

    // Build graph from concept relationships
    const graph = await persistence.conceptRelationship.findGraph(publicId, query.depth);
    return c.json(graph);
  });
}