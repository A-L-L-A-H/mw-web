import { Hono } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { prettyJSON } from 'hono/pretty-json';
import { createPocketBaseAuthAdapter } from './auth/pocketbase-adapter';
import { createPocketBaseUserRoles } from './auth/rbac';
import type { AuthAdapter } from './auth/adapter';
import { SESSION_COOKIE, CSRF_COOKIE } from './auth';
import { registerConceptRoutes } from './routes/concepts';
import { registerOntologyRoutes } from './routes/ontologies';
import { registerResearchRoutes } from './routes/research';
import { registerDocumentRoutes } from './routes/documents';
import { registerAuthRoutes } from './routes/auth';
import { registerBootstrapRoutes } from './routes/bootstrap';
import { createPocketBasePersistenceAdapter, type PocketBasePersistencePort } from '@allah-com/persistence-pocketbase';
import type { PersistencePort } from '@allah-com/ports';
import { authMiddleware, requirePermission } from './middleware/auth';

interface AppOptions {
  readonly pbUrl: string;
  readonly adminToken: string;
  readonly persistence?: PersistencePort;
  readonly authAdapter?: AuthAdapter;
  /** Resolves RBAC role names for a user; injectable for tests. */
  readonly userRoles?: (userId: string) => Promise<readonly string[]>;
}

export interface CorsOptions {
  readonly allowedOrigins: readonly string[];
  readonly cookieDomain?: string;
}

export function createApp(options: AppOptions, corsOptions?: CorsOptions): Hono {
  const app = new Hono();
  const allowedOrigins = corsOptions?.allowedOrigins
    ?? process.env.ALLOWED_ORIGINS?.split(',').map((origin) => origin.trim()).filter(Boolean)
    ?? ['http://localhost:3000', 'http://localhost:3001'];
  const cookieDomain = corsOptions?.cookieDomain ?? process.env.AUTH_COOKIE_DOMAIN;

  // Middleware
  app.use('*', logger());
  app.use('*', prettyJSON());
  app.use('*', cors({
    origin: (origin) => {
      if (allowedOrigins.includes(origin)) return origin;
      return undefined;
    },
    credentials: true,
    allowHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  }));

  // Initialize auth adapter (injectable for tests)
  const authAdapter = options.authAdapter ?? createPocketBaseAuthAdapter({
    endpoint: options.pbUrl,
    adminToken: options.adminToken,
  });

  // Lazy persistence initialization
  let persistence: PocketBasePersistencePort | null = (options.persistence as PocketBasePersistencePort | undefined) ?? null;
  const getPersistence = async (): Promise<PocketBasePersistencePort> => {
    if (persistence) return persistence;
    persistence = await createPocketBasePersistenceAdapter({
      endpoint: options.pbUrl,
      token: options.adminToken,
    });
    return persistence;
  };

  const cookieName = 'allah-com_session';

  // Health endpoint
  app.get('/health', async (c) => {
    const health = persistence
      ? await persistence.health()
      : { status: 'unconfigured' as const, provider: 'none' };
    return c.json({ status: 'ok', service: 'api', version: '0.1.0', timestamp: new Date().toISOString(), persistence: health });
  });

  // Auth routes (v1)
  registerAuthRoutes(app, authAdapter, {
    pbUrl: options.pbUrl,
    cookieName,
    ...(cookieDomain ? { cookieDomain } : {}),
    ...(options.userRoles ? { userRoles: options.userRoles } : {}),
  });

  // One-time first-admin onboarding. Guarded by the ADMIN-role check.
  registerBootstrapRoutes(app, {
    pbUrl: options.pbUrl,
    adminToken: options.adminToken,
    authAdapter,
    cookieName,
    ...(cookieDomain ? { cookieDomain } : {}),
    ...(options.userRoles ? { userRoles: options.userRoles } : {}),
  });

  // Legacy auth routes for backward compatibility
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
    const token = getCookie(c, SESSION_COOKIE);
    if (!token) return c.json({ error: 'unauthorized' }, 401);
    const session = await authAdapter.session(token);
    if (!session) return c.json({ error: 'unauthorized' }, 401);
    return c.json({ userId: session.userId, expiresAt: session.expiresAt });
  });

  app.get('/api/admin/ping', async (c) => {
    const token = getCookie(c, SESSION_COOKIE);
    if (!token) return c.json({ error: 'unauthorized' }, 401);
    return c.json({ error: 'forbidden' }, 403);
  });

  // API v1 routes
  const userRoles = options.userRoles ?? createPocketBaseUserRoles({
    endpoint: options.pbUrl,
    adminToken: options.adminToken,
  });
  const authOptions = { adapter: authAdapter, cookieName, userRoles };

  registerConceptRoutes(app, getPersistence, authOptions);
  registerOntologyRoutes(app, getPersistence, authOptions);
  registerResearchRoutes(app, getPersistence, authOptions);
  registerDocumentRoutes(app, getPersistence, authOptions);

  // Legacy routes for backward compatibility
  app.get('/api/collections/:collection', async (c) => {
    const persistence = await getPersistence();
    const collection = c.req.param('collection');
    const allowed = ['concepts', 'ontologies', 'sources', 'research_claims', 'member_profiles'];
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

  // Protected concept creation (legacy)
  app.post(
    '/api/concepts',
    authMiddleware(authOptions),
    requirePermission('ontology.concept.create', authOptions),
    async (c) => {
      const persistence = await getPersistence();
      const body = await c.req.json<Record<string, unknown>>();
      const publicId = String(body.publicId ?? crypto.randomUUID());
      const created = await persistence.repositories.concepts.create(publicId, body);
      return c.json(created, 201);
    },
  );

  return app;
}

// Server entry point
const pbUrl = process.env.PB_URL_INTERNAL ?? 'http://127.0.0.1:8090';

// Resolve admin token: check environment variable first, then fallback to file
function resolveAdminToken(): string {
  const envToken = process.env.POCKETBASE_ADMIN_TOKEN ?? '';
  if (envToken) return envToken;

  const tokenFile = process.env.POCKETBASE_ADMIN_TOKEN_FILE ?? '';
  if (tokenFile) {
    try {
      const fs = require('node:fs');
      return fs.readFileSync(tokenFile, 'utf8').trim();
    } catch {
      // File doesn't exist or isn't readable yet
      return '';
    }
  }
  return '';
}

const adminToken = resolveAdminToken();

if (!adminToken) {
  console.warn('POCKETBASE_ADMIN_TOKEN not set - running in limited mode');
}

const app = createApp({ pbUrl, adminToken });

export default {
  port: Number(process.env.PORT ?? 8787),
  fetch: app.fetch,
};