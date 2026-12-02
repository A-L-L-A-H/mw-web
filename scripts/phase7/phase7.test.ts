import { expect, test } from 'bun:test';
import type { OntologyGraph } from '../../packages/domain/src/ontology';
import {
  assertEvidence,
  assertProvenance,
  requireOntologyLabels,
  validateGraph,
} from '../../packages/domain/src/index';
import { createSource, canTransition } from '../../packages/application/src/index';
import { exportOntology } from '../../packages/adapters/persistence-pocketbase/src/index';
import { linkConceptToOntology, mapClassification } from '../../packages/application/src/index';
import { createRevision, createDocumentRevision } from '../../packages/application/src/index';
import { createKnowledgeSearchAdapter } from '../../packages/adapters/search-pocketbase/src/index';
import { TaxonomyEditor } from '../../apps/web/src/modules/ontology/taxonomy-editor';

const graph: OntologyGraph = {
  terms: [
    { publicId: 'T1', conceptPublicId: 'C1', taxonomyPublicId: 'X1', label: 'Root', definition: 'Root term' },
    { publicId: 'T2', conceptPublicId: 'C2', taxonomyPublicId: 'X1', label: 'Child', definition: 'Child term' },
  ],
  relations: [{ fromPublicId: 'T2', toPublicId: 'T1', kind: 'broader' }],
};

test('ontology-graph taxonomy-editor classification-mapper concept-ontology', () => {
  expect(validateGraph(graph)).toEqual({ ok: true, cycle: null });
  expect(mapClassification({ termId: 'T1', taxonomyId: 'X1' }).key).toBe('X1:T1');
  expect(linkConceptToOntology(graph, 'C9', 'T1').terms[0].conceptPublicId).toBe('C9');
  expect(JSON.stringify(TaxonomyEditor({ taxonomyId: 'X1' }))).toContain('X1');
});

test('source-crud provenance evidence-record review-status', () => {
  const source = createSource({
    publicId: 'S1', title: 'Quran 2:97', kind: 'scripture', locale: 'ar',
    locator: '2:97', publishedAt: '2026-01-01', retrievedAt: '2026-12-02', status: 'verified',
  });
  expect(source.publicId).toBe('S1');
  assertProvenance({ sourcePublicId: 'S1', locator: '2:97', retrievedAt: '2026-12-02', status: 'verified' });
  assertEvidence({ publicId: 'E1', claimPublicId: 'CL1', sourcePublicId: 'S1', quote: 'Quran 2:97' });
  expect(canTransition('draft', 'in-review')).toBe(true);
  expect(canTransition('approved', 'in-review')).toBe(false);
});

test('ontology-labels ontology-export', () => {
  expect(requireOntologyLabels({ id: 'Akar', en: 'Root', ar: 'جذر' })).toEqual({ id: 'Akar', en: 'Root', ar: 'جذر' });
  expect(exportOntology(graph)).toContain('"publicId": "T1"');
});

test('concept-revision-service document-revision-service', () => {
  expect(createRevision('C1', 'label update', 1).publicId).toBe('REV-C1-1');
  expect(createDocumentRevision('D1', 'new text', 2).publicId).toBe('DOCREV-D1-2');
});

test('knowledge-search-adapter', async () => {
  const adapter = createKnowledgeSearchAdapter({
    async query(request) {
      return { items: [{ id: 'C1', type: 'concept', title: request.query, locale: request.locale, score: 1 }], nextCursor: null };
    },
  });
  const page = await adapter.search({ query: 'knowledge', locale: 'id' });
  expect(adapter.capabilities.fullText).toBe(true);
  expect(page.items[0].title).toBe('knowledge');
});
