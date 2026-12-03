import { Hono } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { configureAuth, getAuth, SESSION_COOKIE, CSRF_COOKIE } from './auth';
import type { AuthSession } from './auth/adapter';
import { createPocketBaseAuthAdapter } from './auth/pocketbase-adapter';
import { isAllowed } from './middleware/policy';
import { authMiddleware, requirePermission } from './middleware/auth';
import { createPocketBasePersistenceAdapter } from '@allah-com/persistence-pocketbase';
import type { PersistencePort } from '@allah-com/ports';

interface AppOptions {
  readonly pbUrl: string;
  readonly adminToken: string;
  readonly persistence?: PersistencePort;
}

export function createApp(options: AppOptions): Hono {
  const app = new Hono();

  const authAdapter = createPocketBaseAuthAdapter({
    endpoint: options.pbUrl,
    adminToken: options.adminToken,
  });
  configureAuth({ adapter: authAdapter, cookieName: SESSION_COOKIE });

  let persistence: PersistencePort | null = options.persistence ?? null;

  app.get('/health', async (c) => {
    const health = persistence
      ? await persistence.health()
      : { status: 'unconfigured' as const, provider: 'none' };
    return c.json({ status: 'ok', service: 'api', persistence: health });
  });

  const sessionFromRequest = async (c: any): Promise<AuthSession | null> => {
    const token = getCookie(c, SESSION_COOKIE);
    if (!token) return null;
    return getAuth().adapter.session(token);
  };

  app.post('/api/auth/signup', async (c) => {
    const body = await c.req.json<{ email?: string; name?: string; password?: string }>();
    if (!body.email || !body.password) return c.json({ error: 'email and password required' }, 400);
    try {
      const user = await authAdapter.createUser({
        email: body.email,
        name: body.name ?? body.email!.split('@')[0]!,
        password: body.password,
      });
      return c.json({ userId: user.id, email: user.email }, 201);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes('exists') || message.includes('400')) return c.json({ error: 'user already exists' }, 409);
      return c.json({ error: message }, 400);
    }
  });

  app.post('/api/auth/login', async (c) => {
    const body = await c.req.json<{ email?: string; password?: string }>();
    if (!body.email || !body.password) return c.json({ error: 'email and password required' }, 400);
    const session = await authAdapter.authenticate(body.email, body.password);
    if (!session) return c.json({ error: 'invalid credentials' }, 401);
    const isSecure = options.pbUrl.startsWith('https://');
    setCookie(c, SESSION_COOKIE, session.token, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: 86400,
    });
    const csrf = crypto.randomUUID();
    setCookie(c, CSRF_COOKIE, csrf, { httpOnly: false, secure: isSecure, sameSite: 'lax', path: '/', maxAge: 86400 });
    return c.json({ userId: session.userId, expiresAt: session.expiresAt });
  });

  app.post('/api/auth/logout', async (c) => {
    const token = getCookie(c, SESSION_COOKIE);
    if (token) await authAdapter.signOut(token);
    setCookie(c, SESSION_COOKIE, '', { maxAge: 0, path: '/' });
    setCookie(c, CSRF_COOKIE, '', { maxAge: 0, path: '/' });
    return c.json({ ok: true });
  });

  app.get('/api/auth/me', async (c) => {
    const session = await sessionFromRequest(c);
    if (!session) return c.json({ error: 'unauthorized' }, 401);
    return c.json({ userId: session.userId, expiresAt: session.expiresAt });
  });

  app.get('/api/admin/ping', async (c) => {
    const session = await sessionFromRequest(c);
    if (!session) return c.json({ error: 'unauthorized' }, 401);
    // Full role resolution requires loading member_profiles via admin token.
    // Without a bound role, the policy correctly denies admin access.
    if (!isAllowed({ role: 'MEMBER' }, 'admin.access')) {
      return c.json({ error: 'forbidden' }, 403);
    }
    return c.json({ pong: true });
  });

  const authOptions = {
    adapter: authAdapter,
    cookieName: SESSION_COOKIE,
  };

  app.get('/api/collections/:collection', async (c) => {
    if (!persistence) {
      persistence = await createPocketBasePersistenceAdapter({
        endpoint: options.pbUrl,
        token: options.adminToken,
      });
    }
    const collection = c.req.param('collection');
    const allowed = ['concepts', 'ontologies', 'sources', 'research', 'community'];
    if (!allowed.includes(collection)) return c.json({ error: 'unknown collection' }, 404);
    const repo = (persistence.repositories as Record<string, any>)[collection];
    const locale = c.req.query('locale');
    if (locale && !['id', 'en', 'ar'].includes(locale)) {
      return c.json({ error: 'unsupported locale' }, 400);
    }
    const page = await repo.list({
      limit: Number(c.req.query('limit') ?? 50),
      ...(locale ? { locale } : {}),
    });
    return c.json(page);
  });

  app.post('/api/concepts', authMiddleware(authOptions), requirePermission('ontology.concept.create', authOptions), async (c) => {
    const body = await c.req.json<Record<string, unknown>>();
    if (!persistence) {
      persistence = await createPocketBasePersistenceAdapter({
        endpoint: options.pbUrl,
        token: options.adminToken,
      });
    }
    const publicId = String(body.publicId ?? crypto.randomUUID());
    const created = await persistence.repositories.concepts.create(publicId, body);
    return c.json(created, 201);
  });

  return app;
}

const pbUrl = process.env.PB_URL_INTERNAL ?? 'http://127.0.0.1:8090';
const adminToken = process.env.POCKETBASE_ADMIN_TOKEN ?? '';

const app = createApp({ pbUrl, adminToken });

export default {
  port: Number(process.env.PORT ?? 8787),
  fetch: app.fetch,
};
