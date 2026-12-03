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

interface GraphNodeView {
  id: string;
  label: string;
  type: 'ontology' | 'taxonomy' | 'concept';
  data: Record<string, unknown>;
}

interface GraphEdgeView {
  id: string;
  source: string;
  target: string;
  type: string;
  label: string;
  data: Record<string, unknown>;
}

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

  // Graph endpoint for visualization.
  // depth 0: ontology node only
  // depth 1: + taxonomy nodes and parent edges
  // depth 2: + concepts classified under those taxonomies
  // depth 3+: + concept-relationship expansion around the classified concepts
  app.get('/v1/ontologies/:publicId/graph', auth, async (c) => {
    const persistence = await getPersistence();
    const publicId = c.req.param('publicId');
    const query = graphQuerySchema.parse(c.req.query());

    const ontology = await persistence.repositories.ontologies.findByPublicId(publicId);
    if (!ontology) return c.json({ error: 'not found' }, 404);

    // `repositories.ontologies` yields raw provider records (snake_case fields),
    // unlike the domain-mapped `taxonomy`/`classification` repositories below.
    const ontologyPublicId = ontology.public_id;
    const nodes: GraphNodeView[] = [];
    const edges: GraphEdgeView[] = [];
    const seenNodes = new Set<string>();
    const seenEdges = new Set<string>();
    const pushNode = (node: GraphNodeView) => {
      if (seenNodes.has(node.id)) return;
      seenNodes.add(node.id);
      nodes.push(node);
    };
    const pushEdge = (edge: GraphEdgeView) => {
      if (seenEdges.has(edge.id)) return;
      seenEdges.add(edge.id);
      edges.push(edge);
    };

    const ontologyNodeId = `ontology-${ontologyPublicId}`;
    pushNode({
      id: ontologyNodeId,
      label: String(ontology.title ?? ''),
      type: 'ontology',
      data: { publicId: ontologyPublicId, locale: ontology.locale, status: ontology.status },
    });

    if (query.depth >= 1) {
      const taxonomies = await persistence.taxonomy.findByOntology(ontologyPublicId);
      for (const taxonomy of taxonomies) {
        pushNode({
          id: `taxonomy-${taxonomy.publicId}`,
          label: taxonomy.name,
          type: 'taxonomy',
          data: {
            publicId: taxonomy.publicId,
            locale: taxonomy.locale,
            status: taxonomy.status,
            parentId: taxonomy.parentId,
          },
        });
      }
      for (const taxonomy of taxonomies) {
        if (!taxonomy.parentId) continue;
        pushEdge({
          id: `taxonomy-edge-${taxonomy.publicId}`,
          source: `taxonomy-${taxonomy.parentId}`,
          target: `taxonomy-${taxonomy.publicId}`,
          type: 'part_of',
          label: 'part of',
          data: { isDirected: true },
        });
      }

      if (query.depth >= 2) {
        const conceptIds = new Set<string>();
        for (const taxonomy of taxonomies) {
          const classifications = await persistence.classification.findByTaxonomy(taxonomy.publicId);
          for (const classification of classifications) {
            conceptIds.add(classification.conceptId);
            const concept = await persistence.repositories.concepts.findByPublicId(classification.conceptId);
            const labels = concept?.labels as Record<string, string> | undefined;
            pushNode({
              id: `concept-${classification.conceptId}`,
              label: labels?.en ?? classification.conceptId,
              type: 'concept',
              data: { publicId: classification.conceptId, locale: classification.locale },
            });
            pushEdge({
              id: `classification-${classification.publicId}`,
              source: `taxonomy-${taxonomy.publicId}`,
              target: `concept-${classification.conceptId}`,
              type: 'related_to',
              label: 'classified under',
              data: { isDirected: false, conceptId: classification.conceptId },
            });
          }
        }

        if (query.depth >= 3) {
          for (const conceptId of conceptIds) {
            const expansion = await persistence.conceptRelationship.findGraph(conceptId, query.depth - 2);
            for (const node of expansion.nodes) pushNode(node as GraphNodeView);
            for (const edge of expansion.edges) {
              pushEdge({
                id: edge.id,
                source: edge.source,
                target: edge.target,
                type: edge.type,
                label: edge.label,
                data: edge.data as unknown as Record<string, unknown>,
              });
            }
          }
        }
      }
    }

    return c.json({ nodes, edges });
  });
}