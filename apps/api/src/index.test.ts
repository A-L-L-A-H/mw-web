import { describe, expect, test } from 'bun:test';
import { createApp } from './index';

const app = createApp({ pbUrl: 'http://127.0.0.1:8090', adminToken: '' });

describe('API vertical slice', () => {
  test('health endpoint responds with service identity', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { service?: string; status?: string };
    expect(body.service).toBe('api');
    expect(body.status).toBe('ok');
  });

  test('signup validates required fields', async () => {
    const res = await app.request('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@example.com' }),
    });
    expect(res.status).toBe(400);
  });

  test('login rejects missing credentials', async () => {
    const res = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(400);
  });

  test('me endpoint requires session', async () => {
    const res = await app.request('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('admin ping requires session', async () => {
    const res = await app.request('/api/admin/ping');
    expect(res.status).toBe(401);
  });

  test('unknown collection rejected', async () => {
    const res = await app.request('/api/collections/not-a-collection');
    expect(res.status).toBe(404);
  });

  test('collection locale query is validated', async () => {
    const res = await app.request('/api/collections/concepts?locale=xx');
    expect(res.status).toBe(400);
  });
});

describe('Phase C auth + RBAC routes', () => {
  test('protected concept creation without session returns 401', async () => {
    const response = await app.request('/api/concepts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ slug: 'x' }),
    });
    expect(response.status).toBe(401);
    expect(((await response.json()) as { code: string }).code).toBe('AUTH_REQUIRED');
  });

  test('invalid login returns 401', async () => {
    const response = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'none@example.test', password: 'wrong' }),
    });
    expect(response.status).toBe(401);
  });
});
