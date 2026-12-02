import { describe, expect, test } from 'bun:test';
import { createInMemoryGateway } from './mapped-repository';
import { createConceptRepository } from './concept-repository';
import { createOntologyRepository } from './ontology-repository';
import { createKnowledgeRepository } from './knowledge-repository';
import { createResearchRepository } from './research-repository';
import { createCommunityRepository } from './community-repository';

describe('concept-repository', () => {
  test('maps public and provider IDs and published status', async () => {
    const repo = createConceptRepository(createInMemoryGateway());
    const env = await repo.createMapped('PUBLIC-C', {
      slug: 'truth',
      labels: { id: 'Kebenaran', en: 'Truth', ar: 'الحقيقة' },
      status: 'published',
    });
    expect(env.publicId).toBe('PUBLIC-C');
    expect(env.entity.labels.en).toBe('Truth');
    const page = await repo.listPublished({ limit: 10 });
    expect(page.items[0]?.publicId).toBe('PUBLIC-C');
  });
});

describe('ontology-repository', () => {
  test('maps ontology records through persistence port', async () => {
    const repo = createOntologyRepository(createInMemoryGateway());
    const env = await repo.create('PUBLIC-O', { title: 'Atlas' });
    expect((await repo.findByProviderId(env.providerId))?.publicId).toBe('PUBLIC-O');
  });
});

describe('knowledge-repository', () => {
  test('preserves source status honesty', async () => {
    const repo = createKnowledgeRepository(createInMemoryGateway());
    const env = await repo.create('PUBLIC-S', { kind: 'reference', status: 'needs-review', locator: 'illustrative' });
    expect(env.entity.status).toBe('needs-review');
  });
});

describe('research-repository', () => {
  test('maps claim and revisions', async () => {
    const repo = createResearchRepository(createInMemoryGateway());
    const env = await repo.create('PUBLIC-R', {
      statement: 'illustrative',
      verification_status: 'unverified',
      evidence_count: 0,
    });
    expect(env.entity.evidenceCount).toBe(0);
    expect((await repo.listRevisions.list({ limit: 10 })).items.length).toBe(0);
  });
});

describe('community-repository', () => {
  test('maps member and discussion records', async () => {
    const repo = createCommunityRepository(createInMemoryGateway());
    const env = await repo.create('PUBLIC-M', { display_name: 'Member', role: 'researcher' });
    expect(env.entity.role).toBe('researcher');
    expect((await repo.listDiscussions.list({ limit: 10 })).items.length).toBe(0);
  });
});
