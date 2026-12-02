import { describe, expect, test } from 'bun:test';
import { assertConceptInvariant, localizedLabel, publishConcept, type Concept } from './concept';
import { assertOntologyInvariant, findCycle, type OntologyGraph } from './ontology';
import { assertClaimInvariant, assertSourceInvariant, type KnowledgeSource } from './knowledge';
import { assertProposalInvariant, assertRoleAuthorization, type MemberProfile } from './community';
import { assertResearchInvariant, nextRevision, type ResearchRecord } from './research';
import { assertEditorialInvariant, transitionDocument, type EditorialDocument } from './editorial';
import { assertActionInvariant, assertReportInvariant, type ModerationReport } from './moderation';
import { createPublicId, isPublicId, mapProviderId, parsePublicId } from './shared/public-id';

const id = createPublicId(1_700_000_000_000, new Uint8Array(10));
const other = createPublicId(1_700_000_000_001, new Uint8Array(10));

describe('phase-1 bounded contexts', () => {
  test('concept invariants and localized label', () => {
    const concept: Concept = {
      publicId: id,
      slug: 'living-atlas',
      labels: { id: 'Atlas Hidup', en: 'Living Atlas', ar: 'الأطلس الحي' },
      status: 'draft',
      summary: [],
    };
    assertConceptInvariant(concept);
    expect(localizedLabel(concept, 'en')).toBe('Living Atlas');
    expect(() => publishConcept(concept)).toThrow();
  });

  test('ontology rejects cycles', () => {
    const graph: OntologyGraph = {
      terms: [
        { publicId: id, conceptPublicId: id, taxonomyPublicId: id, label: 'A', definition: 'A' },
        { publicId: other, conceptPublicId: other, taxonomyPublicId: id, label: 'B', definition: 'B' },
      ],
      relations: [
        { fromPublicId: id, toPublicId: other, kind: 'broader' },
        { fromPublicId: other, toPublicId: id, kind: 'broader' },
      ],
    };
    assertOntologyInvariant(graph);
    expect(findCycle(graph)).toEqual([id, other, id]);
  });

  test('knowledge source claims require provenance', () => {
    const source: KnowledgeSource = {
      publicId: id, title: 'Qur\'an 2:97', kind: 'scripture', locale: 'en', locator: '2:97',
      publishedAt: '2026-01-01T00:00:00.000Z', retrievedAt: '2026-12-02T00:00:00.000Z', status: 'verified',
    };
    assertSourceInvariant(source);
    expect(() => assertClaimInvariant({
      publicId: other, sourcePublicId: other, statement: 'mismatch', confidence: 'high',
    }, source)).toThrow();
  });

  test('community roles and governance proposals', () => {
    const actor: MemberProfile = { publicId: id, displayName: 'Member', roles: ['contributor'] };
    expect(() => assertRoleAuthorization(actor, 'member')).not.toThrow();
    expect(() => assertRoleAuthorization(actor, 'admin')).toThrow();
    expect(() => assertProposalInvariant({
      publicId: id, proposerPublicId: id, proposalType: 'content', status: 'accepted', title: '',
    })).toThrow();
  });

  test('research revisions preserve history', () => {
    const record: ResearchRecord = {
      publicId: id, kind: 'claim', statement: 'claim', evidencePublicIds: [other], revision: 1, status: 'accepted',
    };
    assertResearchInvariant(record);
    expect(nextRevision(record, 'revised').revision).toBe(2);
  });

  test('editorial workflow transitions', () => {
    const document: EditorialDocument = { publicId: id, title: 'Doc', status: 'draft', currentVersion: 1 };
    const revision = { publicId: other, documentPublicId: id, version: 1, body: 'Body', editorPublicId: id };
    expect(() => assertEditorialInvariant(document, revision)).not.toThrow();
    expect(transitionDocument(document, 'in_review').status).toBe('in_review');
    expect(() => transitionDocument(document, 'published')).toThrow();
  });

  test('moderation actions require open report', () => {
    const report: ModerationReport = {
      publicId: id, targetPublicId: other, reporterPublicId: id, reason: 'spam', detail: 'detail', status: 'open',
    };
    assertReportInvariant(report);
    expect(() => assertActionInvariant({
      publicId: other, reportPublicId: id, moderatorPublicId: id, action: 'hide', note: 'note',
    }, report)).not.toThrow();
  });

  test('public IDs are stable and provider-independent', () => {
    expect(isPublicId(id)).toBe(true);
    expect(() => parsePublicId('pb-record-id')).toThrow();
    const mapping = mapProviderId({ publicId: id, providerId: 'abc', provider: 'test-provider' }, 'xyz');
    expect(mapping.providerId).toBe('xyz');
    expect(mapping.publicId).toBe(id);
  });
});
