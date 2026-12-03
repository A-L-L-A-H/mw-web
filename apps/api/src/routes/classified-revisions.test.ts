import { describe, expect, test } from 'bun:test';
import { createApp } from '../index';
import { createPocketBasePersistenceAdapter } from '@allah-com/persistence-pocketbase';
import { createInMemoryGateway } from '../../../../packages/adapters/persistence-pocketbase/src/mapped-repository';

const ONTOLOGY_ID = '01JOOOOOOOOOOOOOOOOOOOOOOO';
const TAXONOMY_FIQH = '01JTTTTTTTTTTTTTTTTTTTTTTT';
const TAXONOMY_USUL = '01JUUUUUUUUUUUUUUUUUUUUUUU';
const CONCEPT_A = '01JAAAAAAAAAAAAAAAAAAAAAAA';
const REVISION_ONE = '01JREVONE00000000000000000';

const stubAuthAdapter = {
  createUser: async () => ({ id: 'u1', email: 'test@example.test', name: 'Test', role: 'EDITOR' }),
  authenticate: async () => ({ token: 'test-session', userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' }),
  session: async (token: string) =>
    token === 'test-session'
      ? { token, userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' }
      : null,
  signOut: async () => undefined,
};

async function createTestApp(roles: readonly string[] = ['EDITOR']) {
  const gateway = createInMemoryGateway({
    ontologies: [
      { id: 'pb-ontology', public_id: ONTOLOGY_ID, locale: 'en', title: 'Atlas', description: '', status: 'published' },
    ],
    taxonomies: [
      { id: 'pb-fiqh', public_id: TAXONOMY_FIQH, locale: 'en', name: 'Fiqh', description: '', ontology: ONTOLOGY_ID, sort_order: 0, status: 'published' },
      { id: 'pb-usul', public_id: TAXONOMY_USUL, locale: 'en', name: 'Usul', description: '', ontology: ONTOLOGY_ID, sort_order: 1, status: 'published' },
    ],
    concepts: [
      {
        id: 'pb-a',
        public_id: CONCEPT_A,
        locale: 'en',
        status: 'published',
        labels: { en: 'Salah', id: 'Shalat' },
        summary: { en: 'Ritual prayer in fiqh' },
      },
    ],
    classifications: [],
    ontology_revisions: [
      {
        id: 'pb-rev-1',
        public_id: REVISION_ONE,
        ontology: ONTOLOGY_ID,
        revision: 1,
        change_summary: 'first publish',
        snapshot: JSON.stringify({
          format: 'ontology-revision/1',
          capturedAt: '2026-01-01T00:00:00.000Z',
          ontology: { publicId: ONTOLOGY_ID, locale: 'en', title: 'Atlas v1', description: '', status: 'published' },
          nodes: [
            { publicId: TAXONOMY_FIQH, name: 'Fiqh (v1)', description: '', status: 'published', parentId: null, sortOrder: 0 },
            { publicId: TAXONOMY_USUL, name: 'Usul (v1)', description: '', status: 'published', parentId: TAXONOMY_FIQH, sortOrder: 1 },
          ],
        }),
      },
    ],
  });

  return createApp(
    {
      pbUrl: 'http://127.0.0.1:8090',
      adminToken: '',
      persistence: await createPocketBasePersistenceAdapter({ gateway }),
      authAdapter: stubAuthAdapter,
      userRoles: async () => roles,
    },
    { allowedOrigins: [] },
  );
}

function request(app: ReturnType<typeof createApp>, path: string, init?: RequestInit) {
  return app.request(path, {
    ...init,
    headers: { cookie: 'allah-com_session=test-session', 'content-type': 'application/json', ...init?.headers },
  });
}

describe('classify endpoint (F.5)', () => {
  test('returns candidate taxonomies ranked by confidence', async () => {
    const app = await createTestApp();
    const response = await request(app, `/v1/concepts/${CONCEPT_A}/classify`, {
      method: 'POST',
      body: JSON.stringify({
        rules: [
          { id: 'fiqh-prayer', taxonomyId: TAXONOMY_FIQH, keywords: ['prayer', 'ritual'], weight: 1 },
          { id: 'usul-rule', taxonomyId: TAXONOMY_USUL, keywords: ['ijtihad'], weight: 1 },
        ],
      }),
    });
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      conceptId: string;
      candidates: { taxonomyId: string; confidence: number; matchedRule: string }[];
      created: unknown[];
    };
    expect(body.conceptId).toBe(CONCEPT_A);
    expect(body.candidates).toHaveLength(1);
    expect(body.candidates[0]).toMatchObject({ taxonomyId: TAXONOMY_FIQH, matchedRule: 'fiqh-prayer' });
    expect(body.created).toHaveLength(0);
  });

  test('apply persists draft secondary classifications idempotently', async () => {
    const app = await createTestApp();
    const payload = JSON.stringify({
      apply: true,
      rules: [{ id: 'fiqh-prayer', taxonomyId: TAXONOMY_FIQH, keywords: ['prayer'] }],
    });

    const first = (await (
      await request(app, `/v1/concepts/${CONCEPT_A}/classify`, { method: 'POST', body: payload })
    ).json()) as { created: { publicId: string; taxonomyId: string }[] };
    expect(first.created).toHaveLength(1);
    expect(first.created[0]?.taxonomyId).toBe(TAXONOMY_FIQH);

    const second = (await (
      await request(app, `/v1/concepts/${CONCEPT_A}/classify`, { method: 'POST', body: payload })
    ).json()) as { created: unknown[] };
    expect(second.created).toHaveLength(0);
  });

  test('requires the concept to exist', async () => {
    const app = await createTestApp();
    const response = await request(app, '/v1/concepts/01JZZZZZZZZZZZZZZZZZZZZZZZ/classify', {
      method: 'POST',
      body: JSON.stringify({ rules: [] }),
    });
    expect(response.status).toBe(404);
  });
});

describe('ontology revision endpoints (F.6)', () => {
  test('lists revisions newest first', async () => {
    const app = await createTestApp();
    const response = await request(app, `/v1/ontologies/${ONTOLOGY_ID}/revisions`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as { items: { publicId: string; revision: number }[] };
    expect(body.items.map((item) => item.revision)).toEqual([1]);
  });

  test('creates a numbered snapshot', async () => {
    const app = await createTestApp();
    const response = await request(app, `/v1/ontologies/${ONTOLOGY_ID}/revisions`, {
      method: 'POST',
      body: JSON.stringify({ changeSummary: 'before revert test' }),
    });
    expect(response.status).toBe(201);
    const body = (await response.json()) as { revision: number; snapshot: string };
    expect(body.revision).toBe(2);
    const snapshot = JSON.parse(body.snapshot) as { format: string; nodes: unknown[] };
    expect(snapshot.format).toBe('ontology-revision/1');
    expect(snapshot.nodes).toHaveLength(2);
  });

  test('revert restores header and taxonomy fields from the snapshot', async () => {
    const app = await createTestApp();
    const response = await request(app, `/v1/ontologies/${ONTOLOGY_ID}/revert/${REVISION_ONE}`, {
      method: 'POST',
      body: '{}',
    });
    expect(response.status).toBe(200);
    const body = (await response.json()) as { reverted: boolean; nodes: { updated: number; reparented: number } };
    expect(body.reverted).toBe(true);
    expect(body.nodes.updated).toBe(2);
    expect(body.nodes.reparented).toBe(1);

    const taxonomy = await app.request(`/v1/ontologies/${ONTOLOGY_ID}/graph?depth=1`, {
      headers: { cookie: 'allah-com_session=test-session' },
    });
    const graph = (await taxonomy.json()) as { nodes: { id: string; label: string }[] };
    expect(graph.nodes.find((node) => node.id === `taxonomy-${TAXONOMY_FIQH}`)?.label).toBe('Fiqh (v1)');
  });

  test('revert rejects revisions belonging to another ontology', async () => {
    const app = await createTestApp();
    const response = await request(app, `/v1/ontologies/01JZZZZZZZZZZZZZZZZZZZZZZZ/revert/${REVISION_ONE}`, {
      method: 'POST',
      body: '{}',
    });
    expect(response.status).toBe(404);
  });

  test('callers without an editing role are forbidden', async () => {
    const app = await createTestApp(['MEMBER']);
    const response = await request(app, `/v1/ontologies/${ONTOLOGY_ID}/revisions`, {
      method: 'POST',
      body: JSON.stringify({ changeSummary: 'denied' }),
    });
    expect(response.status).toBe(403);
  });
});
