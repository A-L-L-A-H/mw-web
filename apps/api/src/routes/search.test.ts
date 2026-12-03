import { test, describe, expect, beforeEach, afterEach } from 'bun:test';
import { Hono } from 'hono';
import { z } from 'zod';
import { authMiddleware, requirePermission } from '../middleware/auth';
import { registerSearchRoutes } from './search';
import type { PocketBasePersistencePort } from '@allah-com/persistence-pocketbase';

const searchQuerySchema = z.object({
  q: z.string().min(1).max(500),
  locale: z.enum(['id', 'en', 'ar']).optional(),
  type: z.string().optional(),
  ontology: z.string().optional(),
  status: z.enum(['draft', 'review', 'published', 'archived']).optional(),
  author: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(20),
  cursor: z.string().optional(),
});

interface TestContext {
  app: Hono;
  persistence: PocketBasePersistencePort;
  mockUserId: string;
  mockRoles: readonly string[];
}

function createTestApp(): TestContext {
  const mockUserId = 'test-user-123';
  const mockRoles: readonly string[] = ['MEMBER'];

  const persistence: PocketBasePersistencePort = {
    capabilities: {
      transactions: 'none',
      cursorPagination: true,
      offsetPagination: true,
      optimisticConcurrency: false,
      atomicUpsert: false,
      fullText: false,
      realtime: false,
      vector: false,
    },
    repositories: {
      concepts: {
        findById: async () => null,
        findByPublicId: async () => null,
        findByProviderId: async () => null,
        list: async () => ({ items: [], nextCursor: null }),
        create: async () => { throw new Error('not implemented'); },
        update: async () => { throw new Error('not implemented'); },
        delete: async () => { throw new Error('not implemented'); },
      },
      ontologies: {
        findById: async () => null,
        findByPublicId: async () => null,
        findByProviderId: async () => null,
        list: async () => ({ items: [], nextCursor: null }),
        create: async () => { throw new Error('not implemented'); },
        update: async () => { throw new Error('not implemented'); },
        delete: async () => { throw new Error('not implemented'); },
      },
      sources: {
        findById: async () => null,
        findByPublicId: async () => null,
        findByProviderId: async () => null,
        list: async () => ({ items: [], nextCursor: null }),
        create: async () => { throw new Error('not implemented'); },
        update: async () => { throw new Error('not implemented'); },
        delete: async () => { throw new Error('not implemented'); },
      },
      research: {
        findById: async () => null,
        findByPublicId: async () => null,
        findByProviderId: async () => null,
        list: async () => ({ items: [], nextCursor: null }),
        create: async () => { throw new Error('not implemented'); },
        update: async () => { throw new Error('not implemented'); },
        delete: async () => { throw new Error('not implemented'); },
      },
      community: {
        findById: async () => null,
        findByPublicId: async () => null,
        findByProviderId: async () => null,
        list: async () => ({ items: [], nextCursor: null }),
        create: async () => { throw new Error('not implemented'); },
        update: async () => { throw new Error('not implemented'); },
        delete: async () => { throw new Error('not implemented'); },
      },
      documents: {
        findById: async () => null,
        findByPublicId: async () => null,
        findByProviderId: async () => null,
        list: async () => ({ items: [], nextCursor: null }),
        create: async () => { throw new Error('not implemented'); },
        update: async () => { throw new Error('not implemented'); },
        delete: async () => { throw new Error('not implemented'); },
      },
    },
    search: {
      capabilities: {
        fullText: false,
        faceted: false,
        localizedAnalyzers: false,
        relevanceScores: false,
      },
      async search(request) {
        if (!request.query || !request.query.trim()) {
          return { items: [], nextCursor: null, totalCount: 0 };
        }
        if (request.filters?.type && request.filters.type !== 'document') {
          throw new Error(`search type ${request.filters.type} unsupported`);
        }
        if (request.filters?.ontology) {
          throw new Error('ontology-filtered document search unsupported');
        }
        const query = request.query.trim().toLowerCase();
        const canSeeUnpublished = request.includeUnpublished === true;

        const documents = [
          { publicId: '01JDOC1', type: 'document', title: 'Welcome to the Atlas', locale: 'en', content: 'This is a welcome document about the knowledge base.', status: 'published', authorPublicId: 'user-1', score: 1 },
          { publicId: '01JDOC2', type: 'document', title: 'Getting Started Guide', locale: 'en', content: 'A guide for new users to get started.', status: 'published', authorPublicId: 'user-2', score: 1 },
          { publicId: '01JDOC3', type: 'document', title: 'Panduan Memulai', locale: 'id', content: 'Panduan untuk pengguna baru.', status: 'published', authorPublicId: 'user-1', score: 1 },
          { publicId: '01JDOC4', type: 'document', title: 'Draft Document', locale: 'en', content: 'This is a draft.', status: 'draft', authorPublicId: 'user-1', score: 1 },
          { publicId: '01JDOC5', type: 'document', title: 'Archived Content', locale: 'en', content: 'Old archived content.', status: 'archived', authorPublicId: 'user-2', score: 1 },
        ];

        let items = documents.filter((doc) => {
          if (doc.locale !== request.locale) return false;
          if (!canSeeUnpublished && doc.status !== 'published') return false;
          if (request.filters?.status && doc.status !== request.filters.status) return false;
          if (request.filters?.author && doc.authorPublicId !== request.filters.author) return false;
          const titleMatch = doc.title.toLowerCase().includes(query);
          const contentMatch = doc.content.toLowerCase().includes(query);
          return titleMatch || contentMatch;
        });

        const limit = request.limit ?? 20;
        const cursor = request.cursor ? parseInt(request.cursor, 10) : 0;
        const pageItems = items.slice(cursor, cursor + limit);

        return {
          items: pageItems,
          nextCursor: items.length > cursor + limit ? String(cursor + limit) : null,
          totalCount: items.length,
        };
      },
    },
    async health() {
      return { status: 'ok', provider: 'test' };
    },
  };

  const stubAuthAdapter = {
    createUser: async () => ({ id: 'u1', email: 'test@example.test', name: 'Test', role: 'MEMBER' }),
    authenticate: async () => ({ token: 'test-session', userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' }),
    session: async (token: string) =>
      token === 'test-session' ? { token, userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' } : null,
    signOut: async () => undefined,
  };

  const authOptions = {
    adapter: stubAuthAdapter,
    cookieName: 'allah-com_session',
    userRoles: async () => mockRoles,
  };

  const app = new Hono();
  registerSearchRoutes(app, async () => persistence, authOptions);

  return { app, persistence, mockUserId, mockRoles };
}

describe('GET /v1/search', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestApp();
  });

  test('returns 400 when query parameter is missing', async () => {
    const res = await ctx.app.request('/v1/search', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(400);
  });

  test('returns 400 when query parameter is empty', async () => {
    const res = await ctx.app.request('/v1/search?q=', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(400);
  });

  test('returns 401 when unauthenticated', async () => {
    const res = await ctx.app.request('/v1/search?q=welcome');
    expect(res.status).toBe(401);
  });

  test('returns 403 when user lacks knowledge.read permission', async () => {
    const app = new Hono();
    const stubAuthAdapter = {
      session: async (token: string) =>
        token === 'test-session' ? { token, userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' } : null,
    };
    const authOptions = {
      adapter: stubAuthAdapter,
      cookieName: 'allah-com_session',
      userRoles: async () => ['MODERATOR'],
    };
    const auth = authMiddleware(authOptions);
    app.get('/v1/search', auth, requirePermission('knowledge.read', authOptions), async (c) => {
      return c.json({ data: [], meta: { nextCursor: null, totalCount: 0 } });
    });
    const res = await app.request('/v1/search?q=welcome', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(403);
  });

  test('returns 200 for MEMBER role with published documents', async () => {
    const res = await ctx.app.request('/v1/search?q=welcome', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toBeDefined();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.meta).toBeDefined();
    expect(body.meta.nextCursor).toBeDefined();
    expect(body.meta.totalCount).toBeDefined();
  });

  test('returns matching results for query "welcome"', async () => {
    const res = await ctx.app.request('/v1/search?q=welcome', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data[0].title.toLowerCase()).toContain('welcome');
  });

  test('returns matching results for query "guide"', async () => {
    const res = await ctx.app.request('/v1/search?q=guide', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data[0].title.toLowerCase()).toContain('guide');
  });

  test('returns locale-filtered results', async () => {
    const res = await ctx.app.request('/v1/search?q=panduan&locale=id', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data[0].locale).toBe('id');
  });

  test('returns status-filtered results for EDITOR role', async () => {
    const app = new Hono();
    const stubAuthAdapter = {
      session: async (token: string) =>
        token === 'test-session' ? { token, userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' } : null,
    };
    const authOptions = {
      adapter: stubAuthAdapter,
      cookieName: 'allah-com_session',
      userRoles: async () => ['EDITOR'],
    };
    const persistence = ctx.persistence;
    registerSearchRoutes(app, async () => persistence, authOptions);
    const res = await app.request('/v1/search?q=draft&status=draft', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data[0].status).toBe('draft');
  });

  test('MEMBER role cannot see draft documents by default', async () => {
    const res = await ctx.app.request('/v1/search?q=draft', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    // Should not find draft document because MEMBER only sees published
    expect(body.data.length).toBe(0);
  });

  test('supports cursor pagination', async () => {
    const res1 = await ctx.app.request('/v1/search?q=document&limit=2', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res1.status).toBe(200);
    const body1 = await res1.json();
    expect(body1.data.length).toBeLessThanOrEqual(2);
    if (body1.meta.nextCursor) {
      const res2 = await ctx.app.request(`/v1/search?q=document&limit=2&cursor=${body1.meta.nextCursor}`, {
        headers: { Cookie: 'allah-com_session=test-session' },
      });
      expect(res2.status).toBe(200);
      const body2 = await res2.json();
      expect(body2.data.length).toBeLessThanOrEqual(2);
    }
  });

  test('returns unsupported error for type filter other than document', async () => {
    const res = await ctx.app.request('/v1/search?q=test&type=concept', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(500); // Internal error due to unsupported operation
  });

  test('returns unsupported error for ontology filter', async () => {
    const res = await ctx.app.request('/v1/search?q=test&ontology=onto-1', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(500); // Internal error due to unsupported operation
  });

  test('author filter works', async () => {
    const res = await ctx.app.request('/v1/search?q=welcome&author=user-1', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data[0].authorPublicId).toBe('user-1');
  });

  test('response envelope shape matches Phase D standard', async () => {
    const res = await ctx.app.request('/v1/search?q=welcome', {
      headers: { Cookie: 'allah-com_session=test-session' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
    expect(body).toHaveProperty('meta');
    expect(body.meta).toHaveProperty('nextCursor');
    expect(body.meta).toHaveProperty('totalCount');
  });
});