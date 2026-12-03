import { describe, expect, test } from 'bun:test';
import { createApp } from '../index';
import { createPocketBasePersistenceAdapter } from '@allah-com/persistence-pocketbase';
import { createInMemoryGateway } from '../../../../packages/adapters/persistence-pocketbase/src/mapped-repository';

const ONTOLOGY_ID = '01JOOOOOOOOOOOOOOOOOOOOOOO';
const TAXONOMY_ROOT = '01JTTTTTTTTTTTTTTTTTTTTTTT';
const TAXONOMY_CHILD = '01JSSSSSSSSSSSSSSSSSSSSSSS';
const CONCEPT_A = '01JAAAAAAAAAAAAAAAAAAAAAAA';
const CONCEPT_B = '01JBBBBBBBBBBBBBBBBBBBBBBB';
const CONCEPT_C = '01JCCCCCCCCCCCCCCCCCCCCCCC';
const RELATION_TYPE_ID = '01JRRRRRRRRRRRRRRRRRRRRRRR';
const RELATION_AB = '01JABABABABABABABABABABABA';
const RELATION_BC = '01JBCBCBCBCBCBCBCBCBCBCBCB';
const CLASSIFICATION_A = '01JXAXAXAXAXAXAXAXAXAXAXAX';
const CLASSIFICATION_B = '01JXBXBXBXBXBXBXBXBXBXBXBX';

const stubAuthAdapter = {
  createUser: async () => ({ id: 'u1', email: 'test@example.test', name: 'Test', role: 'EDITOR' }),
  authenticate: async () => ({ token: 'test-session', userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' }),
  session: async (token: string) =>
    token === 'test-session'
      ? { token, userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' }
      : null,
  signOut: async () => undefined,
};

async function createTestApp() {
  const gateway = createInMemoryGateway({
    ontologies: [
      { id: 'pb-ontology', public_id: ONTOLOGY_ID, locale: 'en', title: 'Atlas', status: 'published' },
    ],
    taxonomies: [
      { id: 'pb-tax-root', public_id: TAXONOMY_ROOT, locale: 'en', name: 'Root', ontology: ONTOLOGY_ID, status: 'published' },
      { id: 'pb-tax-child', public_id: TAXONOMY_CHILD, locale: 'en', name: 'Branch', ontology: ONTOLOGY_ID, parent: TAXONOMY_ROOT, status: 'published' },
    ],
    concepts: [
      { id: 'pb-a', public_id: CONCEPT_A, locale: 'en', labels: { en: 'Alpha' } },
      { id: 'pb-b', public_id: CONCEPT_B, locale: 'en', labels: { en: 'Beta' } },
      { id: 'pb-c', public_id: CONCEPT_C, locale: 'en', labels: { en: 'Gamma' } },
    ],
    classifications: [
      { id: 'pb-cls-a', public_id: CLASSIFICATION_A, locale: 'en', concept: CONCEPT_A, taxonomy: TAXONOMY_ROOT, kind: 'primary', status: 'published' },
      { id: 'pb-cls-b', public_id: CLASSIFICATION_B, locale: 'en', concept: CONCEPT_B, taxonomy: TAXONOMY_CHILD, kind: 'primary', status: 'published' },
    ],
    relationship_types: [
      {
        id: 'pb-reltype',
        public_id: RELATION_TYPE_ID,
        locale: 'en',
        name: 'is_a',
        inverse_name: 'has subtype',
        status: 'published',
      },
    ],
    concept_relationships: [
      {
        id: 'pb-ab',
        public_id: RELATION_AB,
        locale: 'en',
        from_concept: CONCEPT_A,
        to_concept: CONCEPT_B,
        relation_type: RELATION_TYPE_ID,
        is_directed: true,
        status: 'published',
      },
      {
        id: 'pb-bc',
        public_id: RELATION_BC,
        locale: 'en',
        from_concept: CONCEPT_B,
        to_concept: CONCEPT_C,
        relation_type: RELATION_TYPE_ID,
        is_directed: true,
        status: 'published',
      },
    ],
  });

  return createApp(
    {
      pbUrl: 'http://127.0.0.1:8090',
      adminToken: '',
      persistence: await createPocketBasePersistenceAdapter({ gateway }),
      authAdapter: stubAuthAdapter,
    },
    { allowedOrigins: [] },
  );
}

function request(app: ReturnType<typeof createApp>, path: string) {
  return app.request(path, { headers: { cookie: 'allah-com_session=test-session' } });
}

describe('F.3 graph API endpoint', () => {
  test('requires a session', async () => {
    const app = await createTestApp();
    const response = await app.request(`/v1/ontologies/${ONTOLOGY_ID}/graph`);
    expect(response.status).toBe(401);
  });

  test('depth 0 returns only the ontology node', async () => {
    const response = await request(await createTestApp(), `/v1/ontologies/${ONTOLOGY_ID}/graph?depth=0`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      nodes: { id: string; label: string; type: string; data: { publicId: string } }[];
      edges: unknown[];
    };
    expect(body.nodes).toHaveLength(1);
    expect(body.nodes[0]).toMatchObject({
      id: `ontology-${ONTOLOGY_ID}`,
      label: 'Atlas',
      type: 'ontology',
      data: { publicId: ONTOLOGY_ID },
    });
    expect(body.edges).toHaveLength(0);
  });

  test('depth 2 returns ontology, taxonomy, and concept nodes with edges', async () => {
    const response = await request(await createTestApp(), `/v1/ontologies/${ONTOLOGY_ID}/graph?depth=2`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      nodes: { id: string; label: string; type: string; data: { publicId: string } }[];
      edges: { id: string; source: string; target: string; type: string; label: string }[];
    };
    expect(body.nodes.map((node) => node.type).sort()).toEqual([
      'concept',
      'concept',
      'ontology',
      'taxonomy',
      'taxonomy',
    ]);
    expect(body.nodes.find((node) => node.label === 'Alpha')?.data.publicId).toBe(CONCEPT_A);
    expect(body.edges).toContainEqual(
      expect.objectContaining({
        source: `taxonomy-${TAXONOMY_ROOT}`,
        target: `taxonomy-${TAXONOMY_CHILD}`,
        type: 'part_of',
      }),
    );
    expect(body.edges).toContainEqual(
      expect.objectContaining({
        source: `taxonomy-${TAXONOMY_ROOT}`,
        target: `concept-${CONCEPT_A}`,
        type: 'related_to',
      }),
    );
  });

  test('depth 3 adds concept relationship edges', async () => {
    const response = await request(await createTestApp(), `/v1/ontologies/${ONTOLOGY_ID}/graph?depth=3`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      nodes: { label: string }[];
      edges: { id: string; source: string; target: string; type: string }[];
    };
    expect(body.nodes.map((node) => node.label).sort()).toEqual(['Alpha', 'Atlas', 'Beta', 'Branch', 'Gamma', 'Root']);
    expect(body.edges).toContainEqual(
      expect.objectContaining({
        id: RELATION_AB,
        source: `concept-${CONCEPT_A}`,
        target: `concept-${CONCEPT_B}`,
        type: 'is_a',
      }),
    );
  });

  test('returns 404 for an unknown ontology', async () => {
    const response = await request(await createTestApp(), '/v1/ontologies/01JZZZZZZZZZZZZZZZZZZZZZZZZ/graph');
    expect(response.status).toBe(404);
  });
});
