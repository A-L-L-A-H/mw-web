import { describe, expect, test } from 'bun:test';
import { createApp } from '../index';
import { createPocketBasePersistenceAdapter } from '@allah-com/persistence-pocketbase';
import { createInMemoryGateway } from '../../../../packages/adapters/persistence-pocketbase/src/mapped-repository';

const DOCUMENT_ID = '01JDOCEXPORT000000000000001';
const AUTHOR_ID = '01JAUTHOREXPORT00000000000001';

const stubAuthAdapter = {
  createUser: async () => ({ id: 'u1', email: 'test@example.test', name: 'Test', role: 'EDITOR' }),
  authenticate: async () => ({ token: 'test-session', userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' }),
  session: async (token: string) =>
    token === 'test-session' ? { token, userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' } : null,
  signOut: async () => undefined,
};

function documentFixture(status: string, locale = 'en', title = 'Test Document') {
  return {
    id: 'pb-document',
    public_id: DOCUMENT_ID,
    locale,
    title,
    slug: 'test-document',
    content: JSON.stringify({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Hello' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'World' }] },
      ],
    }),
    format: 'markdown',
    status,
    author_public_id: AUTHOR_ID,
    published_at: null,
    tags: '[]',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

async function createTestApp(roles: readonly string[], status = 'published', locale = 'en', title = 'Test Document') {
  const gateway = createInMemoryGateway({ knowledge_documents: [documentFixture(status, locale, title)] });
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
  return app;
}

function exportRequest(app: ReturnType<typeof createApp>, format?: string, withCookie = true) {
  return app.request(`/v1/documents/${DOCUMENT_ID}/export${format ? `?format=${format}` : ''}`, {
    headers: withCookie ? { cookie: 'allah-com_session=test-session' } : {},
  });
}

describe('document export', () => {
  test('exports markdown with correct content type and disposition', async () => {
    const app = await createTestApp(['MEMBER']);
    const response = await exportRequest(app, 'md');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/markdown');
    expect(response.headers.get('content-disposition')).toContain('attachment; filename="Test-Document.md"');
    const body = await response.text();
    expect(body).toContain('# Hello');
    expect(body).toContain('World');
  });

  test('exports HTML with correct content type', async () => {
    const app = await createTestApp(['MEMBER']);
    const response = await exportRequest(app, 'html');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
    const body = await response.text();
    expect(body).toContain('<h1>Hello</h1>');
    expect(body).toContain('<p>World</p>');
  });

  test('exports valid EPUB bytes', async () => {
    const app = await createTestApp(['MEMBER']);
    const response = await exportRequest(app, 'epub');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/epub+zip');
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);
  });

  test('defaults to markdown when format omitted', async () => {
    const app = await createTestApp(['MEMBER']);
    const response = await exportRequest(app);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/markdown');
  });

  test('returns 400 for invalid format', async () => {
    const app = await createTestApp(['MEMBER']);
    const response = await exportRequest(app, 'docx');
    expect(response.status).toBe(400);
    const body = await response.json() as { code: string };
    expect(body.code).toBe('INVALID_EXPORT_FORMAT');
  });

  test('returns 501 for PDF with honest code', async () => {
    const app = await createTestApp(['MEMBER']);
    const response = await exportRequest(app, 'pdf');
    expect(response.status).toBe(501);
    const body = await response.json() as { code: string };
    expect(body.code).toBe('UNSUPPORTED_EXPORT_FORMAT');
  });

  test('returns 401 without authentication', async () => {
    const app = await createTestApp(['MEMBER']);
    const response = await exportRequest(app, 'md', false);
    expect(response.status).toBe(401);
  });

  test('returns 403 for role without knowledge.read', async () => {
    const app = await createTestApp(['MODERATOR']);
    const response = await exportRequest(app, 'md');
    expect(response.status).toBe(403);
  });

  test('returns 404 for draft to MEMBER', async () => {
    const app = await createTestApp(['MEMBER'], 'draft');
    const response = await exportRequest(app, 'md');
    expect(response.status).toBe(404);
  });

  test('EDITOR can export draft', async () => {
    const app = await createTestApp(['EDITOR'], 'draft');
    const response = await exportRequest(app, 'md');
    expect(response.status).toBe(200);
  });

  test('encodes non-ASCII title in filename*', async () => {
    const app = await createTestApp(['MEMBER'], 'published', 'ar', 'كتاب الاختبار');
    const response = await exportRequest(app, 'md');
    expect(response.status).toBe(200);
    const disposition = response.headers.get('content-disposition')!;
    expect(disposition).toContain("filename*=UTF-8''");
    expect(disposition).toContain(encodeURIComponent('كتاب الاختبار'));
  });

  test('returns 404 for missing document', async () => {
    const gateway = createInMemoryGateway({ knowledge_documents: [] });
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
    const response = await exportRequest(app, 'md');
    expect(response.status).toBe(404);
  });
});