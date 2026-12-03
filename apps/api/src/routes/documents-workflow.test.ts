import { beforeEach, describe, expect, test } from 'bun:test';
import { createApp } from '../index';
import { createPocketBasePersistenceAdapter } from '@allah-com/persistence-pocketbase';
import { createInMemoryGateway } from '../../../../packages/adapters/persistence-pocketbase/src/mapped-repository';

const DOCUMENT_ID = '01JDOCWORKFLOW000000000000000';
const AUTHOR_ID = '01JAUTHORWORKFLOW0000000000000';

const stubAuthAdapter = {
  createUser: async () => ({ id: 'u1', email: 'test@example.test', name: 'Test', role: 'EDITOR' }),
  authenticate: async () => ({ token: 'test-session', userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' }),
  session: async (token: string) =>
    token === 'test-session' ? { token, userId: 'u1', expiresAt: '2099-01-01T00:00:00.000Z' } : null,
  signOut: async () => undefined,
};

function documentFixture(status: string) {
  return {
    id: 'pb-document',
    public_id: DOCUMENT_ID,
    locale: 'en',
    title: 'Workflow document',
    slug: 'workflow-document',
    content: '{"type":"doc"}',
    format: 'markdown',
    status,
    author_public_id: AUTHOR_ID,
    published_at: null,
    tags: '[]',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

async function createTestApp(roles: readonly string[], status = 'draft') {
  const gateway = createInMemoryGateway({ knowledge_documents: [documentFixture(status)] });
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

describe('document publishing workflow', () => {
  let setup: Awaited<ReturnType<typeof createTestApp>>;

  beforeEach(async () => {
    setup = await createTestApp(['EDITOR']);
  });

  test('submit-review moves draft to review, creates revision and notification', async () => {
    const response = await request(setup.app, `/v1/documents/${DOCUMENT_ID}/submit-review`, { reviewNote: 'Ready for review' });
    expect(response.status).toBe(200);
    const payload = await response.json() as { status: string; notification: { event: string } };
    expect(payload.status).toBe('review');
    expect(payload.notification.event).toBe('submitted');
    const revisions = await setup.gateway.list('document_revisions', {});
    expect(revisions.items).toHaveLength(1);
    expect(revisions.items[0]?.rationale).toBe('Ready for review');
    const document = await setup.gateway.findByPublicId('knowledge_documents', DOCUMENT_ID);
    expect(document?.status).toBe('review');
  });

  test('approve publishes the document and records published_at', async () => {
    const reviewSetup = await createTestApp(['EDITOR'], 'review');
    const response = await request(reviewSetup.app, `/v1/documents/${DOCUMENT_ID}/approve`, { reviewNote: 'Approved' });
    expect(response.status).toBe(200);
    const document = await reviewSetup.gateway.findByPublicId('knowledge_documents', DOCUMENT_ID);
    expect(document?.status).toBe('published');
    expect(document?.published_at).toBeTruthy();
  });

  test('reject returns a reviewed document to draft', async () => {
    const reviewSetup = await createTestApp(['EDITOR'], 'review');
    const response = await request(reviewSetup.app, `/v1/documents/${DOCUMENT_ID}/reject`, { reviewNote: 'Needs sources' });
    expect(response.status).toBe(200);
    const document = await reviewSetup.gateway.findByPublicId('knowledge_documents', DOCUMENT_ID);
    expect(document?.status).toBe('draft');
    const notifications = await reviewSetup.gateway.list('document_notifications', {});
    expect(notifications.items[0]?.event).toBe('rejected');
  });

  test('schedule creates a scheduled_publishing record and notification', async () => {
    const response = await request(setup.app, `/v1/documents/${DOCUMENT_ID}/schedule`, {
      publishAt: '2099-01-01T12:00:00.000Z',
      action: 'publish',
    });
    expect(response.status).toBe(200);
    const scheduled = await setup.gateway.list('scheduled_publishing', {});
    expect(scheduled.items).toHaveLength(1);
    expect(scheduled.items[0]).toMatchObject({
      target_type: 'document',
      target_public_id: DOCUMENT_ID,
      action: 'publish',
      scheduled_at: '2099-01-01T12:00:00.000Z',
      status: 'pending',
    });
  });

  test('publish and archive complete the lifecycle', async () => {
    const reviewSetup = await createTestApp(['EDITOR'], 'review');
    const published = await request(reviewSetup.app, `/v1/documents/${DOCUMENT_ID}/publish`, {});
    expect(published.status).toBe(200);
    const archived = await request(reviewSetup.app, `/v1/documents/${DOCUMENT_ID}/archive`, {});
    expect(archived.status).toBe(200);
    const document = await reviewSetup.gateway.findByPublicId('knowledge_documents', DOCUMENT_ID);
    expect(document?.status).toBe('archived');
  });

  test('admin can approve because permission checks include workflow roles', async () => {
    const reviewSetup = await createTestApp(['ADMIN'], 'review');
    const response = await request(reviewSetup.app, `/v1/documents/${DOCUMENT_ID}/approve`, {});
    expect(response.status).toBe(200);
  });

  test('viewer cannot approve', async () => {
    const reviewSetup = await createTestApp(['VIEWER'], 'review');
    const response = await request(reviewSetup.app, `/v1/documents/${DOCUMENT_ID}/approve`, {});
    expect(response.status).toBe(403);
  });

  test('invalid transitions return 409 without mutating the document', async () => {
    const response = await request(setup.app, `/v1/documents/${DOCUMENT_ID}/archive`, {});
    expect(response.status).toBe(200);
    const second = await request(setup.app, `/v1/documents/${DOCUMENT_ID}/approve`, {});
    expect(second.status).toBe(409);
    const document = await setup.gateway.findByPublicId('knowledge_documents', DOCUMENT_ID);
    expect(document?.status).toBe('archived');
  });

  test('workflow listing endpoints return created records', async () => {
    await request(setup.app, `/v1/documents/${DOCUMENT_ID}/submit-review`, {});
    const notifications = await setup.app.request(`/v1/documents/${DOCUMENT_ID}/notifications`, {
      headers: { cookie: 'allah-com_session=test-session' },
    });
    expect(notifications.status).toBe(200);
    expect((await notifications.json() as { items: unknown[] }).items).toHaveLength(1);
    const schedules = await setup.app.request(`/v1/documents/${DOCUMENT_ID}/schedule`, {
      headers: { cookie: 'allah-com_session=test-session' },
    });
    expect(schedules.status).toBe(200);
  });

  test('auth/me exposes roles for role-aware UI', async () => {
    const response = await setup.app.request('/v1/auth/me', {
      headers: { cookie: 'allah-com_session=test-session' },
    });
    expect(response.status).toBe(200);
    expect(await response.json() as { roles: string[] }).toMatchObject({ roles: ['EDITOR'] });
  });
});
