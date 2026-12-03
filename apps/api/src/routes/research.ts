import { z } from 'zod';
import type { Hono } from 'hono';
import { authMiddleware, requirePermission } from '../middleware/auth';
import type { PersistencePort } from '@allah-com/ports';

const researchCreateSchema = z.object({
  publicId: z.string().uuid().optional(),
  locale: z.enum(['id', 'en', 'ar']),
  type: z.enum(['claim', 'interpretation', 'hypothesis', 'conclusion']),
  statement: z.string().min(1),
  status: z.enum(['proposed', 'testing', 'supported', 'rejected', 'draft', 'published', 'archived']).default('proposed'),
  sourceId: z.string().uuid().optional(),
  claimId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
});

const researchUpdateSchema = researchCreateSchema.partial().omit({ publicId: true });

const researchListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.string().optional(),
  locale: z.enum(['id', 'en', 'ar']).optional(),
  type: z.enum(['claim', 'interpretation', 'hypothesis', 'conclusion']).optional(),
  status: z.enum(['proposed', 'testing', 'supported', 'rejected', 'draft', 'published', 'archived']).optional(),
});

export function registerResearchRoutes(
  app: Hono,
  getPersistence: () => Promise<PersistencePort>,
  authOptions: { adapter: any; cookieName: string },
) {
  const auth = authMiddleware(authOptions);

  app.get('/v1/research', auth, async (c) => {
    const persistence = await getPersistence();
    const parsed = researchListQuerySchema.parse(c.req.query());
    const query = {
      limit: parsed.limit,
      ...(parsed.cursor !== undefined ? { cursor: parsed.cursor } : {}),
      ...(parsed.locale !== undefined ? { locale: parsed.locale } : {}),
      ...(parsed.status !== undefined ? { status: parsed.status } : {}),
      ...(parsed.type !== undefined ? { filter: `type = "${parsed.type}"` } : {}),
    };
    const page = await persistence.repositories.research.list(query);
    return c.json(page);
  });

  app.get('/v1/research/:publicId', auth, async (c) => {
    const persistence = await getPersistence();
    const publicId = c.req.param('publicId');
    const item = await persistence.repositories.research.findByPublicId(publicId);
    if (!item) return c.json({ error: 'not found' }, 404);
    return c.json(item);
  });

  app.post(
    '/v1/research',
    auth,
    requirePermission('research.create', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const body = researchCreateSchema.parse(await c.req.json());
      const publicId = body.publicId ?? crypto.randomUUID();
      const created = await persistence.repositories.research.create(publicId, body);
      return c.json(created, 201);
    },
  );

  app.patch(
    '/v1/research/:publicId',
    auth,
    requirePermission('research.update', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const body = researchUpdateSchema.parse(await c.req.json());
      const updated = await persistence.repositories.research.update(publicId, body);
      return c.json(updated);
    },
  );

  app.delete(
    '/v1/research/:publicId',
    auth,
    requirePermission('research.delete', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      await persistence.repositories.research.delete(publicId);
      return c.json({ ok: true });
    },
  );
}