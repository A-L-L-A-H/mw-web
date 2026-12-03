import { z } from 'zod';
import type { Hono } from 'hono';
import { ClassificationEngine, createPublicId, type ClassificationRule, type PublicId } from '@allah-com/domain';
import type { PocketBasePersistencePort } from '@allah-com/persistence-pocketbase';
import { authMiddleware, requirePermission } from '../middleware/auth';

const conceptCreateSchema = z.object({
  publicId: z.string().uuid().optional(),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/),
  locale: z.enum(['id', 'en', 'ar']),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  labels: z.record(z.string()).default({}),
  summary: z.record(z.string()).optional(),
  ontologyId: z.string().min(1).max(100).optional(),
});

const conceptUpdateSchema = conceptCreateSchema.partial().omit({ publicId: true });

const conceptListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.string().optional(),
  locale: z.enum(['id', 'en', 'ar']).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  ontologyId: z.string().min(1).max(100).optional(),
});

const classifyRuleSchema = z.object({
  id: z.string().min(1).max(200),
  taxonomyId: z.string().min(1).max(100),
  keywords: z.array(z.string().min(1)).min(1),
  weight: z.number().positive().max(100).optional(),
});

const classifyBodySchema = z.object({
  rules: z.array(classifyRuleSchema).default([]),
  /** Create secondary classifications for each returned candidate. */
  apply: z.boolean().default(false),
});

export function registerConceptRoutes(
  app: Hono,
  getPersistence: () => Promise<PocketBasePersistencePort>,
  authOptions: { adapter: any; cookieName: string; userRoles?: (userId: string) => Promise<readonly string[]> },
) {
  const auth = authMiddleware(authOptions);

  app.get('/v1/concepts', auth, async (c) => {
    const persistence = await getPersistence();
    const parsed = conceptListQuerySchema.parse(c.req.query());

    // Concepts carry no ontology column; resolve ontology -> taxonomies ->
    // classifications -> concept public IDs and filter with an equality OR chain
    // (valid PocketBase syntax supported by both gateways).
    let ontologyFilter: string | undefined;
    if (parsed.ontologyId !== undefined) {
      const taxonomies = await persistence.taxonomy.findByOntology(parsed.ontologyId);
      const conceptIds = new Set<string>();
      for (const taxonomy of taxonomies) {
        const classifications = await persistence.classification.findByTaxonomy(taxonomy.publicId);
        for (const classification of classifications) conceptIds.add(classification.conceptId);
      }
      if (conceptIds.size === 0) return c.json({ items: [], nextCursor: null });
      ontologyFilter = [...conceptIds].map((id) => `public_id = "${id}"`).join(' || ');
    }

    const query = {
      limit: parsed.limit,
      ...(parsed.cursor !== undefined ? { cursor: parsed.cursor } : {}),
      ...(parsed.locale !== undefined ? { locale: parsed.locale } : {}),
      ...(parsed.status !== undefined ? { status: parsed.status } : {}),
      ...(ontologyFilter !== undefined ? { filter: ontologyFilter } : {}),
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

  // Rule-based classification (F.5). Rules are supplied with the request until a
  // classification_rules collection exists; `apply` persists the candidates as
  // secondary classifications, skipping taxonomy/concept pairs already linked.
  app.post(
    '/v1/concepts/:publicId/classify',
    auth,
    requirePermission('ontology.concept.update', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const body = classifyBodySchema.parse(await c.req.json());

      const concept = await persistence.repositories.concepts.findByPublicId(publicId);
      if (!concept) return c.json({ error: 'not found' }, 404);

      const engine = new ClassificationEngine(body.rules as unknown as readonly ClassificationRule[]);
      const candidates = engine.classify({
        ...(typeof concept.title === 'string' ? { title: concept.title } : {}),
        ...(typeof concept.summary === 'string'
          ? { summary: concept.summary }
          : concept.summary && typeof concept.summary === 'object'
            ? { summary: Object.values(concept.summary as Record<string, string>).join(' ') }
            : {}),
        ...(concept.labels && typeof concept.labels === 'object'
          ? { labels: concept.labels as Record<string, string> }
          : typeof concept.labels === 'string'
            ? { labels: JSON.parse(concept.labels) as Record<string, string> }
            : {}),
      });

      const locale = (concept.locale as 'id' | 'en' | 'ar' | undefined) ?? 'en';
      const created: { publicId: string; taxonomyId: string; confidence: number }[] = [];
      if (body.apply && candidates.length > 0) {
        const existing = await persistence.classification.findByConcept(publicId);
        const linkedTaxonomies = new Set(existing.map((classification) => classification.taxonomyId));
        for (const candidate of candidates) {
          if (linkedTaxonomies.has(candidate.taxonomyId)) continue;
          const envelope = await persistence.classification.create({
            publicId: createPublicId(),
            locale,
            conceptId: publicId as PublicId,
            taxonomyId: candidate.taxonomyId,
            kind: 'secondary',
            status: 'draft',
          });
          created.push({
            publicId: envelope.publicId,
            taxonomyId: candidate.taxonomyId,
            confidence: candidate.confidence,
          });
        }
      }

      return c.json({ conceptId: publicId, candidates, created });
    },
  );
}