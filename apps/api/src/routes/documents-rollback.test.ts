import { beforeEach, describe, expect, test } from 'bun:test';
import { createApp } from '../index';
import { createPocketBasePersistenceAdapter } from '@allah-com/persistence-pocketbase';
import { createInMemoryGateway, type ProviderRecord } from '../../../../packages/adapters/persistence-pocketbase/src/mapped-repository';

const DOCUMENT_ID = '01JDOCROLLBACK000000000000000';
const AUTHOR_ID = '01JAUTHORROLLBACK00000000000';

const stubAuthAdapter = {
  createUser: async () => ({ id: 'u1', email: 'test@example.test', name: 'Test', role: 'EDITOR' }),
  authenticate: async () => ({ token: 'test-session', userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' }),
  session: async (token: string) =>
    token === 'test-session' ? { token, userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' } : null,
  signOut: async () => undefined,
};

function documentFixture(status: string, version = 1) {
  return {
    id: 'pb-document',
    public_id: DOCUMENT_ID,
    locale: 'en',
    title: `Document v${version}`,
    slug: 'rollback-document',
    content: JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: `Version ${version} content` }] }] }),
    format: 'markdown',
    status,
    author_public_id: AUTHOR_ID,
    published_at: status === 'published' ? '2026-01-01T00:00:00.000Z' : null,
    tags: '[]',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

function revisionFixture(version: number, content: string, title = `Version ${version}`) {
  const docContent = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: content }] }] };
  return {
    id: `pb-rev-${version}`,
    public_id: `01JREV${String(version).padStart(2, '0')}ROLLBACK0000000`,
    document: 'pb-document',
    version,
    previous_state: version > 1 ? { title: `Version ${version - 1}`, content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: `Version ${version - 1} content` }] }] } } : null,
    new_state: { title, content: docContent },
    rationale: `Created version ${version}`,
    actor_public_id: AUTHOR_ID,
    created_at: `2026-01-0${version}T00:00:00.000Z`,
  };
}

async function createTestApp(roles: readonly string[], status = 'published', revisions: readonly ProviderRecord[] = []) {
  const gateway = createInMemoryGateway({
    knowledge_documents: [documentFixture(status)],
    document_revisions: revisions,
    publication_rollback: [],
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

function request(app: ReturnType<typeof createApp>, path: string, body?: unknown) {
  return app.request(path, {
    method: 'POST',
    headers: { cookie: 'allah-com_session=test-session', 'content-type': 'application/json' },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

describe('document rollback', () => {
  let setup: Awaited<ReturnType<typeof createTestApp>>;

  beforeEach(async () => {
    const revs = [
      revisionFixture(1, 'First version content', 'First version'),
      revisionFixture(2, 'Second version content', 'Second version'),
      revisionFixture(3, 'Third version content', 'Third version'),
    ];
    setup = await createTestApp(['EDITOR'], 'published', revs);
  });

  test('rollback to valid version restores content and creates rollback record', async () => {
    const response = await request(setup.app, `/v1/documents/${DOCUMENT_ID}/rollback`, { targetVersion: 1 });
    expect(response.status).toBe(200);
    const payload = await response.json() as { rolledBack: boolean; documentId: string; targetVersion: number; status: string; rollback: { status: string } };
    expect(payload.rolledBack).toBe(true);
    expect(payload.targetVersion).toBe(1);
    expect(payload.status).toBe('published');

    const document = await setup.gateway.findByPublicId('knowledge_documents', DOCUMENT_ID);
    expect(document?.status).toBe('published');
    expect(document?.title).toBe('First version');
    const contentObj = typeof document?.content === 'string' ? JSON.parse(document.content) : document?.content;
    const extractedText = contentObj?.content?.[0]?.content?.[0]?.text ?? '';
    expect(extractedText).toContain('First version content');

    const rollbacks = await setup.gateway.list('publication_rollback', {});
    expect(rollbacks.items).toHaveLength(1);
    expect(rollbacks.items[0]?.target_type).toBe('document');
    expect(rollbacks.items[0]?.target_public_id).toBe(DOCUMENT_ID);
    expect(rollbacks.items[0]?.rollback_to_version).toBe(1);
    expect(rollbacks.items[0]?.status).toBe('executed');

    // Verify new revision was created for the rollback via the repository (which
    // resolves the document relation to its internal PocketBase id).
    const revisions = await setup.gateway.list('document_revisions', { limit: 10 });
    // Original 3 + 1 rollback = 4
    expect(revisions.items.length).toBe(4);
    const rollbackRev = revisions.items.find((r: unknown) => String((r as Record<string, unknown>).rationale).includes('Rolled back to version 1'));
    expect(rollbackRev).toBeTruthy();
  });

  test('rollback to non-existent version returns 404', async () => {
    const response = await request(setup.app, `/v1/documents/${DOCUMENT_ID}/rollback`, { targetVersion: 99 });
    expect(response.status).toBe(404);
  });

  test('rollback without permission returns 403', async () => {
    const viewerSetup = await createTestApp(['VIEWER'], 'published', [
      revisionFixture(1, 'First version content'),
      revisionFixture(2, 'Second version content'),
    ]);
    const response = await request(viewerSetup.app, `/v1/documents/${DOCUMENT_ID}/rollback`, { targetVersion: 1 });
    expect(response.status).toBe(403);
  });

  test('rollback includes custom reason in rollback record', async () => {
    const response = await request(setup.app, `/v1/documents/${DOCUMENT_ID}/rollback`, {
      targetVersion: 2,
      reason: 'Reverting breaking changes',
    });
    expect(response.status).toBe(200);
    const rollbacks = await setup.gateway.list('publication_rollback', {});
    expect(rollbacks.items[0]?.reason).toBe('Reverting breaking changes');
  });

  test('rollback to latest version still creates audit trail', async () => {
    const response = await request(setup.app, `/v1/documents/${DOCUMENT_ID}/rollback`, { targetVersion: 3 });
    expect(response.status).toBe(200);
    const rollbacks = await setup.gateway.list('publication_rollback', {});
    expect(rollbacks.items[0]?.rollback_to_version).toBe(3);
    const revisions = await setup.gateway.list('document_revisions', { limit: 10 });
    expect(revisions.items.length).toBe(4);
  });
});