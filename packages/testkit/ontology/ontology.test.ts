import { describe, expect, test } from 'bun:test';
import {
  ClassificationEngine,
  applyMove,
  applyReorder,
  collectDescendants,
  createPublicId,
  createRevisionSnapshot,
  exportTaxonomy,
  importTaxonomy,
  validateMove,
} from '../../domain/src/index';
import type { Ontology, PublicId, TaxonomyExportNode, TaxonomyNode } from '../../domain/src/index';
import { createInMemoryGateway } from '../../adapters/persistence-pocketbase/src/mapped-repository';
import {
  createConceptRelationshipRepository,
  createOntologyRepository,
  createOntologyRevisionRepository,
  createRelationTypeRepository,
  createTaxonomyRepository,
} from '../../adapters/persistence-pocketbase/src/ontology-repository';

const ONTOLOGY_ID = 'ont-1' as PublicId;

function makeNode(partial: Partial<TaxonomyNode> & { publicId: PublicId; name: string }): TaxonomyNode {
  return {
    locale: 'en',
    description: '',
    status: 'published',
    ontologyId: ONTOLOGY_ID,
    parentId: null,
    sortOrder: 0,
    createdAt: new Date(0),
    updatedAt: new Date(0),
    ...partial,
  };
}

describe('graph traversal', () => {
  test('findGraph returns concept nodes and relationship edges', async () => {
    const alpha = createPublicId();
    const beta = createPublicId();
    const gateway = createInMemoryGateway({
      concepts: [
        { id: 'c-alpha', public_id: alpha, locale: 'en', labels: { en: 'Alpha' } },
        { id: 'c-beta', public_id: beta, locale: 'en', labels: { en: 'Beta' } },
      ],
    });

    const relationTypes = createRelationTypeRepository(gateway);
    const relationType = await relationTypes.create({
      publicId: createPublicId(),
      locale: 'en',
      name: 'is_a',
      inverseName: 'has subtype',
      status: 'published',
    });

    const relationships = createConceptRelationshipRepository(gateway);
    await relationships.create({
      publicId: createPublicId(),
      locale: 'en',
      fromConceptId: alpha,
      toConceptId: beta,
      relationTypeId: relationType.publicId as PublicId,
      isDirected: true,
      status: 'published',
    });

    const graph = await relationships.findGraph(alpha, 2);
    expect(graph.nodes.map((n) => n.label).sort()).toEqual(['Alpha', 'Beta']);
    expect(graph.edges).toHaveLength(1);
    expect(graph.edges[0]?.source).toBe(`concept-${alpha}`);
    expect(graph.edges[0]?.target).toBe(`concept-${beta}`);
    expect(graph.edges[0]?.type).toBe('is_a');

    const shallow = await relationships.findGraph(alpha, 0);
    expect(shallow.nodes.map((n) => n.label)).toEqual(['Alpha']);
  });
});

describe('taxonomy tree operations through the persistence adapter', () => {
  test('moveNode reparents nodes and prevents cycles', async () => {
    const gateway = createInMemoryGateway();
    const ontologies = createOntologyRepository(gateway);
    const ontology = await ontologies.create({
      publicId: createPublicId(),
      locale: 'en',
      title: 'Atlas',
      description: '',
      status: 'draft',
    });

    const taxonomies = createTaxonomyRepository(gateway);
    const make = (name: string, parentId: PublicId | null, sortOrder = 0) =>
      taxonomies.create({
        publicId: createPublicId(),
        locale: 'en',
        name,
        description: '',
        status: 'published',
        ontologyId: ontology.publicId as PublicId,
        parentId,
        sortOrder,
      });

    const root = await make('Root', null);
    const child = await make('Child', root.publicId as PublicId);
    const grandchild = await make('Grandchild', child.publicId as PublicId);

    await taxonomies.moveNode(grandchild.publicId, null, 1);
    expect((await taxonomies.findByPublicId(grandchild.publicId))?.parentId).toBeNull();

    await expect(
      taxonomies.moveNode(root.publicId, child.publicId as PublicId, 0),
    ).rejects.toThrow('would create cycle');
  });

  test('reorderChildren updates sort order', async () => {
    const gateway = createInMemoryGateway();
    const taxonomies = createTaxonomyRepository(gateway);
    const make = (name: string, parentId: PublicId | null, sortOrder: number) =>
      taxonomies.create({
        publicId: createPublicId(),
        locale: 'en',
        name,
        description: '',
        status: 'published',
        ontologyId: ONTOLOGY_ID,
        parentId,
        sortOrder,
      });

    const root = await make('Root', null, 0);
    const first = await make('First', root.publicId as PublicId, 0);
    const second = await make('Second', root.publicId as PublicId, 1);

    await taxonomies.reorderChildren(root.publicId, [second.publicId, first.publicId]);
    expect((await taxonomies.findByPublicId(first.publicId))?.sortOrder).toBe(1);
    expect((await taxonomies.findByPublicId(second.publicId))?.sortOrder).toBe(0);
  });

  test('pure move and reorder helpers validate structure', () => {
    const root = makeNode({ publicId: createPublicId(), name: 'Root' });
    const child = makeNode({ publicId: createPublicId(), name: 'Child', parentId: root.publicId });
    const grandchild = makeNode({ publicId: createPublicId(), name: 'Grandchild', parentId: child.publicId });
    const nodes = [root, child, grandchild];

    expect(collectDescendants(nodes, root.publicId).map((n) => n.name).sort()).toEqual(['Child', 'Grandchild']);
    expect(() => validateMove(nodes, root.publicId, grandchild.publicId)).toThrow('would create cycle');
    expect(() => validateMove(nodes, child.publicId, child.publicId)).toThrow('cannot be its own parent');

    const moved = applyMove(nodes, grandchild.publicId, null, 2);
    expect(moved.find((n) => n.publicId === grandchild.publicId)?.parentId).toBeNull();
    expect(nodes.find((n) => n.publicId === grandchild.publicId)?.parentId).toBe(child.publicId);

    const reordered = applyReorder(nodes, root.publicId, [child.publicId]);
    expect(reordered.find((n) => n.publicId === child.publicId)?.sortOrder).toBe(0);
    expect(() => applyReorder(nodes, root.publicId, [grandchild.publicId])).toThrow('is not a child');
  });
});

describe('taxonomy import/export roundtrip', () => {
  test('export produces nested JSON and import flattens it back pre-order', () => {
    const root = makeNode({ publicId: createPublicId(), name: 'Root', sortOrder: 0 });
    const a = makeNode({ publicId: createPublicId(), name: 'A', parentId: root.publicId, sortOrder: 1 });
    const b = makeNode({ publicId: createPublicId(), name: 'B', parentId: root.publicId, sortOrder: 0 });
    const a1 = makeNode({ publicId: createPublicId(), name: 'A1', parentId: a.publicId, sortOrder: 0 });
    const nodes = [a, root, a1, b];

    const exported = exportTaxonomy(nodes, ONTOLOGY_ID, null, new Date(0));
    expect(exported.roots.map((r) => r.name)).toEqual(['Root']);
    expect(exported.roots[0]?.children.map((c) => c.name)).toEqual(['B', 'A']);
    expect(exported.roots[0]?.children[1]?.children.map((c) => c.name)).toEqual(['A1']);
    expect(exported.exportedAt).toBe(new Date(0).toISOString());

    interface ImportNodeShape {
      name: string;
      description: string;
      children: ImportNodeShape[];
    }
    const toImport = (node: TaxonomyExportNode): ImportNodeShape => ({
      name: node.name,
      description: node.description,
      children: node.children.map(toImport),
    });

    const plan = importTaxonomy({ ontologyId: ONTOLOGY_ID, roots: exported.roots.map(toImport) });
    expect(plan.map((entry) => entry.name)).toEqual(['Root', 'B', 'A', 'A1']);
    const rootEntry = plan.find((entry) => entry.name === 'Root');
    const aEntry = plan.find((entry) => entry.name === 'A');
    const a1Entry = plan.find((entry) => entry.name === 'A1');
    expect(rootEntry?.parentKey).toBeNull();
    expect(aEntry?.parentKey).toBe(rootEntry?.key);
    expect(a1Entry?.parentKey).toBe(aEntry?.key);
    expect(plan.every((entry) => entry.key.trim().length > 0)).toBe(true);
  });
});

describe('classification engine', () => {
  test('classify returns expected taxonomies ranked by confidence', () => {
    const quranTaxonomy = createPublicId();
    const fiqhTaxonomy = createPublicId();
    const engine = new ClassificationEngine([
      { id: 'quran-rule', taxonomyId: quranTaxonomy, keywords: ['quran', 'revelation'] },
      { id: 'fiqh-rule', taxonomyId: fiqhTaxonomy, keywords: ['fiqh', 'ruling'], weight: 0.5 },
      { id: 'unmatched-rule', taxonomyId: createPublicId(), keywords: ['astronomy'] },
    ]);

    const results = engine.classify({
      title: 'Quran and revelation',
      summary: 'A study of fiqh rulings and tafsir',
      labels: { id: 'Studi Quran' },
    });

    expect(results).toHaveLength(2);
    expect(results[0]?.taxonomyId).toBe(quranTaxonomy);
    expect(results[0]?.confidence).toBe(1);
    expect(results[0]?.matchedRule).toBe('quran-rule');
    expect(results.find((r) => r.taxonomyId === fiqhTaxonomy)?.confidence).toBe(0.5);
  });
});

describe('ontology revisions', () => {
  test('snapshots are stored immutable and latest revision wins', async () => {
    const gateway = createInMemoryGateway();
    const ontologyId = createPublicId();
    const revisions = createOntologyRevisionRepository(gateway);
    const ontology: Ontology = {
      publicId: ontologyId,
      locale: 'en',
      title: 'Atlas',
      description: '',
      status: 'published',
      createdAt: new Date(0),
      updatedAt: new Date(0),
    };
    const nodes = [makeNode({ publicId: createPublicId(), name: 'Root' })];
    const snapshot = createRevisionSnapshot(ontology, nodes, new Date(0));

    await revisions.create({
      publicId: createPublicId(),
      ontologyId,
      revision: 1,
      snapshot,
      changeSummary: 'first publish',
    });
    await revisions.create({
      publicId: createPublicId(),
      ontologyId,
      revision: 2,
      snapshot,
      changeSummary: 'second publish',
    });

    const latest = await revisions.findLatest(ontologyId);
    expect(latest?.revision).toBe(2);
    expect(latest?.changeSummary).toBe('second publish');
    const parsed = JSON.parse(latest?.snapshot ?? '{}') as { format?: string; nodes?: unknown[] };
    expect(parsed.format).toBe('ontology-revision/1');
    expect(parsed.nodes).toHaveLength(1);
    expect((await revisions.listByOntology(ontologyId)).map((r) => r.revision)).toEqual([2, 1]);
  });
});
