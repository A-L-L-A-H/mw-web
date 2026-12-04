import { beforeEach, describe, expect, test } from 'bun:test';
import { createApp } from '../index';
import { createPocketBasePersistenceAdapter } from '@allah-com/persistence-pocketbase';
import { createInMemoryGateway } from '../../../../packages/adapters/persistence-pocketbase/src/mapped-repository';

const DOCUMENT_ID_1 = '01JDOCSEARCH000000000001';
const DOCUMENT_ID_2 = '01JDOCSEARCH000000000002';
const DOCUMENT_ID_3 = '01JDOCSEARCH000000000003';
const DOCUMENT_ID_4 = '01JDOCSEARCH000000000004';
const DOCUMENT_ID_5 = '01JDOCSEARCH000000000005';
const AUTHOR_ID_1 = '01JAUTHSEARCH00000000001';
const AUTHOR_ID_2 = '01JAUTHSEARCH00000000002';

function documentFixture(id: string, authorId: string, locale: string, title: string, content: string, status: string) {
  return {
    id: `pb-${id}`,
    public_id: id,
    locale,
    title,
    slug: title.toLowerCase().replace(/\s+/g, '-'),
    content: JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: content }] }] }),
    format: 'markdown',
    status,
    author_public_id: authorId,
    published_at: status === 'published' ? '2026-01-01T00:00:00.000Z' : null,
    tags: '[]',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

const stubAuthAdapter = {
  createUser: async () => ({ id: 'u1', email: 'test@example.test', name: 'Test', role: 'MEMBER' }),
  authenticate: async () => ({ token: 'test-session', userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' }),
  session: async (token: string) =>
    token === 'test-session' ? { token, userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' } : null,
  signOut: async () => undefined,
};

async function createTestApp(roles: readonly string[]) {
  const gateway = createInMemoryGateway({
    knowledge_documents: [
      documentFixture(DOCUMENT_ID_1, AUTHOR_ID_1, 'en', 'Welcome to the Atlas', 'This is a welcome document about the knowledge base.', 'published'),
      documentFixture(DOCUMENT_ID_2, AUTHOR_ID_2, 'en', 'Getting Started Guide', 'A guide for new users to get started.', 'published'),
      documentFixture(DOCUMENT_ID_3, AUTHOR_ID_1, 'id', 'Panduan Memulai', 'Panduan untuk pengguna baru.', 'published'),
      documentFixture(DOCUMENT_ID_4, AUTHOR_ID_1, 'en', 'Draft Document', 'This is a draft.', 'draft'),
      documentFixture(DOCUMENT_ID_5, AUTHOR_ID_2, 'en', 'Archived Content', 'Old archived content.', 'archived'),
    ],
  });
  const app = createApp(
    {
      pbUrl: 'http://127.0.0.1:8090',
      adminToken: '',
      persistence: await createPocketBasePersistenceAdapter({ gateway }),
      authAdapter: stubAuthAdapter,
      userRoles: async () => roles,
    },
    { allowedOrigins: [] },
  );
  return { app, gateway };
}

interface SearchResponseBody {
  data: Array<{ publicId: string; title: string; locale: string; status?: string; authorPublicId?: string; highlights?: string[] }>;
  meta: { nextCursor: string | null; totalCount: number };
}

async function search(app: ReturnType<typeof createApp>, query: string, headers: Record<string, string> = {}) {
  const res = await app.request(`/v1/search?${query}`, {
    headers: { cookie: 'allah-com_session=test-session', ...headers },
  });
  return { res, body: (await res.json()) as SearchResponseBody };
}

describe('GET /v1/search', () => {
  let member: Awaited<ReturnType<typeof createTestApp>>;
  let editor: Awaited<ReturnType<typeof createTestApp>>;
  let moderator: Awaited<ReturnType<typeof createTestApp>>;

  beforeEach(async () => {
    member = await createTestApp(['MEMBER']);
    editor = await createTestApp(['EDITOR']);
    moderator = await createTestApp(['MODERATOR']);
  });

  test('returns 400 when query parameter is missing', async () => {
    const { res } = await search(member.app, '');
    expect(res.status).toBe(400);
  });

  test('returns 400 when query parameter is empty', async () => {
    const { res } = await search(member.app, 'q=');
    expect(res.status).toBe(400);
  });

  test('returns 400 for invalid locale', async () => {
    const { res } = await search(member.app, 'q=welcome&locale=xx');
    expect(res.status).toBe(400);
  });

  test('returns 401 when unauthenticated', async () => {
    const res = await member.app.request('/v1/search?q=welcome');
    expect(res.status).toBe(401);
  });

  test('returns 403 when user lacks knowledge.read permission', async () => {
    const { res } = await search(moderator.app, 'q=welcome');
    expect(res.status).toBe(403);
  });

  test('returns 200 for MEMBER role with published documents', async () => {
    const { res, body } = await search(member.app, 'q=welcome');
    expect(res.status).toBe(200);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.meta.nextCursor).toBeDefined();
    expect(body.meta.totalCount).toBeDefined();
  });

  test('returns matching results for query "welcome"', async () => {
    const { res, body } = await search(member.app, 'q=welcome');
    expect(res.status).toBe(200);
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data[0]!.title.toLowerCase()).toContain('welcome');
  });

  test('returns matching results for query "guide"', async () => {
    const { res, body } = await search(member.app, 'q=guide');
    expect(res.status).toBe(200);
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data[0]!.title.toLowerCase()).toContain('guide');
  });

  test('returns locale-filtered results', async () => {
    const { res, body } = await search(member.app, 'q=panduan&locale=id');
    expect(res.status).toBe(200);
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data[0]!.locale).toBe('id');
  });

  test('returns status-filtered results for EDITOR role', async () => {
    const { res, body } = await search(editor.app, 'q=draft&status=draft');
    expect(res.status).toBe(200);
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data[0]!.status).toBe('draft');
  });

  test('MEMBER role cannot see draft documents by default', async () => {
    const { res, body } = await search(member.app, 'q=draft');
    expect(res.status).toBe(200);
    expect(body.data.length).toBe(0);
  });

  test('supports cursor pagination', async () => {
    const first = await search(member.app, 'q=document&limit=1');
    expect(first.res.status).toBe(200);
    expect(first.body.data.length).toBeLessThanOrEqual(1);
    if (first.body.meta.nextCursor) {
      const second = await search(member.app, `q=document&limit=1&cursor=${encodeURIComponent(first.body.meta.nextCursor)}`);
      expect(second.res.status).toBe(200);
      expect(second.body.data.length).toBeLessThanOrEqual(1);
    }
  });

  test('returns 400 for unsupported type filter', async () => {
    const { res } = await search(member.app, 'q=test&type=concept');
    expect(res.status).toBe(400);
  });

  test('returns 400 for unsupported ontology filter', async () => {
    const { res } = await search(member.app, 'q=test&ontology=onto-1');
    expect(res.status).toBe(400);
  });

  test('author filter works', async () => {
    const { res, body } = await search(member.app, `q=welcome&author=${AUTHOR_ID_1}`);
    expect(res.status).toBe(200);
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data[0]!.authorPublicId).toBe(AUTHOR_ID_1);
  });

  test('escapes author filter values instead of injecting filter syntax', async () => {
    // An unescaped quote would break out of the filter literal; escaped, it matches nothing.
    const { res, body } = await search(member.app, `q=welcome&author=${encodeURIComponent('01JAUTHSEARCH00000000001"')}`);
    expect(res.status).toBe(200);
    expect(body.data.length).toBe(0);
  });

  test('response envelope shape matches Phase D standard', async () => {
    const { res, body } = await search(member.app, 'q=welcome');
    expect(res.status).toBe(200);
    expect(body).toHaveProperty('data');
    expect(body).toHaveProperty('meta');
    expect(body.meta).toHaveProperty('nextCursor');
    expect(body.meta).toHaveProperty('totalCount');
  });

  test('highlights escape stored HTML before marking matches', async () => {
    const gateway = createInMemoryGateway({
      knowledge_documents: [documentFixture(DOCUMENT_ID_1, AUTHOR_ID_1, 'en', '<script>alert(1)</script> welcome', 'body content', 'published')],
    });
    const app = createApp(
      {
        pbUrl: 'http://127.0.0.1:8090',
        adminToken: '',
        persistence: await createPocketBasePersistenceAdapter({ gateway }),
        authAdapter: stubAuthAdapter,
        userRoles: async () => ['MEMBER'],
      },
      { allowedOrigins: [] },
    );
    const { res, body } = await search(app, 'q=welcome');
    expect(res.status).toBe(200);
    const serialized = JSON.stringify(body.data[0]?.highlights ?? []);
    expect(serialized).not.toContain('<script>');
    expect(serialized).toContain('&lt;script&gt;');
  });

  // H.4: Typeahead / autocomplete tests
  test('suggest endpoint returns lightweight suggestions for MEMBER', async () => {
    const { res, body } = await suggest(member.app, 'q=welcome');
    expect(res.status).toBe(200);
    expect(Array.isArray(body.suggestions)).toBe(true);
    expect(body.suggestions.length).toBeGreaterThan(0);
    expect(body.suggestions[0]).toHaveProperty('id');
    expect(body.suggestions[0]).toHaveProperty('title');
    expect(body.suggestions[0]).toHaveProperty('type');
    expect(body.suggestions[0]).toHaveProperty('locale');
  });

  test('suggest endpoint limits results via limit parameter', async () => {
    const { res, body } = await suggest(member.app, 'q=welcome&limit=1');
    expect(res.status).toBe(200);
    expect(body.suggestions.length).toBeLessThanOrEqual(1);
  });

  test('suggest endpoint returns 400 when query is missing', async () => {
    const { res } = await suggest(member.app, 'q=');
    expect(res.status).toBe(400);
  });

  test('suggest endpoint returns 401 when unauthenticated', async () => {
    const res = await member.app.request('/v1/search/suggest?q=welcome');
    expect(res.status).toBe(401);
  });

  test('suggest endpoint returns 403 when user lacks knowledge.read permission', async () => {
    const { res } = await suggest(moderator.app, 'q=welcome');
    expect(res.status).toBe(403);
  });

  test('suggest respects locale filter', async () => {
    const { res, body } = await suggest(member.app, 'q=panduan&locale=id');
    expect(res.status).toBe(200);
    expect(body.suggestions.length).toBeGreaterThan(0);
    expect(body.suggestions[0]!.locale).toBe('id');
  });

  test('suggest defaults to published-only (no draft results)', async () => {
    const { res, body } = await suggest(member.app, 'q=draft');
    expect(res.status).toBe(200);
    expect(body.suggestions.length).toBe(0);
  });
});

async function suggest(app: ReturnType<typeof createApp>, query: string, headers: Record<string, string> = {}) {
  const res = await app.request(`/v1/search/suggest?${query}`, {
    headers: { cookie: 'allah-com_session=test-session', ...headers },
  });
  return { res, body: (await res.json()) as { suggestions: Array<{ id: string; title: string; type: string; locale: string }> } };
}