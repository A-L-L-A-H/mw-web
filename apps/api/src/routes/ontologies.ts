import { z } from 'zod';
import type { Hono } from 'hono';
import { createPublicId, createRevisionSnapshot, type PublicId } from '@allah-com/domain';
import { authMiddleware, requirePermission } from '../middleware/auth';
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

const revisionCreateSchema = z.object({
  changeSummary: z.string().max(2000).default('manual snapshot'),
});

const revisionSnapshotSchema = z.object({
  format: z.literal('ontology-revision/1'),
  capturedAt: z.string(),
  ontology: z.object({
    publicId: z.string(),
    locale: z.enum(['id', 'en', 'ar']),
    title: z.string(),
    description: z.string(),
    status: z.enum(['draft', 'published', 'archived']),
  }),
  nodes: z.array(
    z.object({
      publicId: z.string(),
      name: z.string(),
      description: z.string(),
      status: z.enum(['draft', 'published', 'archived']),
      parentId: z.string().nullable(),
      sortOrder: z.number(),
    }),
  ),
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

  // F.6 revision endpoints. Revisions are immutable snapshots of the ontology
  // header plus its taxonomy tree; publishing hooks that auto-snapshot will
  // arrive with the publication workflow (Phase G).
  app.get('/v1/ontologies/:publicId/revisions', auth, async (c) => {
    const persistence = await getPersistence();
    const publicId = c.req.param('publicId');
    const ontology = await persistence.repositories.ontologies.findByPublicId(publicId);
    if (!ontology) return c.json({ error: 'not found' }, 404);
    const revisions = await persistence.ontologyRevision.listByOntology(publicId);
    return c.json({ items: revisions, nextCursor: null });
  });

  app.post(
    '/v1/ontologies/:publicId/revisions',
    auth,
    requirePermission('ontology.update', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const body = revisionCreateSchema.parse(await c.req.json().catch(() => ({})));
      const ontology = await persistence.repositories.ontologies.findByPublicId(publicId);
      if (!ontology) return c.json({ error: 'not found' }, 404);

      const nodes = await persistence.taxonomy.findByOntology(publicId);
      const snapshot = createRevisionSnapshot(
        {
          publicId: publicId as PublicId,
          locale: (ontology.locale as 'id' | 'en' | 'ar' | undefined) ?? 'en',
          title: String(ontology.title ?? ''),
          description: String(ontology.description ?? ''),
          status: (ontology.status as 'draft' | 'published' | 'archived' | undefined) ?? 'draft',
          createdAt: new Date(String(ontology.created ?? 0)),
          updatedAt: new Date(String(ontology.updated ?? 0)),
        },
        nodes,
      );
      const latest = await persistence.ontologyRevision.findLatest(publicId);
      const revision = await persistence.ontologyRevision.create({
        publicId: createPublicId(),
        ontologyId: publicId as PublicId,
        revision: (latest?.revision ?? 0) + 1,
        snapshot,
        changeSummary: body.changeSummary,
      });
      return c.json(revision, 201);
    },
  );

  app.post(
    '/v1/ontologies/:publicId/revert/:revisionId',
    auth,
    requirePermission('ontology.update', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const publicId = c.req.param('publicId');
      const revisionId = c.req.param('revisionId');

      const ontology = await persistence.repositories.ontologies.findByPublicId(publicId);
      if (!ontology) return c.json({ error: 'not found' }, 404);
      const revision = await persistence.ontologyRevision.findByPublicId(revisionId);
      if (!revision || revision.ontologyId !== publicId) {
        return c.json({ error: 'revision not found' }, 404);
      }

      let snapshot;
      try {
        snapshot = revisionSnapshotSchema.parse(JSON.parse(revision.snapshot));
      } catch {
        return c.json({ error: 'revision snapshot is unreadable' }, 422);
      }

      await persistence.ontology.update(publicId, {
        title: snapshot.ontology.title,
        description: snapshot.ontology.description,
        status: snapshot.ontology.status,
      });

      // Reconcile taxonomy nodes: create missing, update existing. Parents are
      // applied in a second pass so forward references inside the snapshot resolve.
      const existingNodes = new Map(
        (await persistence.taxonomy.findByOntology(publicId)).map((node) => [node.publicId as string, node]),
      );
      let createdNodes = 0;
      let updatedNodes = 0;
      for (const node of snapshot.nodes) {
        const existing = existingNodes.get(node.publicId);
        try {
          if (existing) {
            await persistence.taxonomy.update(node.publicId as PublicId, {
              name: node.name,
              description: node.description,
              status: node.status,
              sortOrder: node.sortOrder,
            });
            updatedNodes += 1;
          } else {
            await persistence.taxonomy.create({
              publicId: node.publicId as PublicId,
              locale: snapshot.ontology.locale,
              name: node.name,
              description: node.description,
              status: node.status,
              ontologyId: publicId as PublicId,
              parentId: null,
              sortOrder: node.sortOrder,
            });
            createdNodes += 1;
          }
        } catch {
          // One unreadable node must not abort the whole revert; report counts.
        }
      }
      let movedNodes = 0;
      for (const node of snapshot.nodes) {
        if (node.parentId === null) continue;
        try {
          await persistence.taxonomy.update(node.publicId as PublicId, { parentId: node.parentId as PublicId });
          movedNodes += 1;
        } catch {
          // Same partial-failure policy as above.
        }
      }

      return c.json({
        reverted: true,
        ontologyId: publicId,
        revision: revision.revision,
        nodes: { created: createdNodes, updated: updatedNodes, reparented: movedNodes },
      });
    },
  );
}