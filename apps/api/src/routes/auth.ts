import { z } from 'zod';
import type { Hono } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { authMiddleware, type AuthContext } from '../middleware/auth';
import type { AuthAdapter } from '../auth/adapter';
import { SESSION_COOKIE, CSRF_COOKIE } from '../auth';

declare module 'hono' {
  interface ContextVariableMap {
    auth: AuthContext;
  }
}

const signupSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(200).optional(),
  password: z.string().min(8).max(128),
  locale: z.enum(['id', 'en', 'ar']).default('id'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().optional(),
});

export function registerAuthRoutes(
  app: Hono,
  authAdapter: AuthAdapter,
  options: { pbUrl: string; cookieName: string; cookieDomain?: string; userRoles?: (userId: string) => Promise<readonly string[]> },
) {
  const isSecure = options.pbUrl.startsWith('https://');
  const cookieOptions = {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
    ...(options.cookieDomain ? { domain: options.cookieDomain } : {}),
  };

  // Signup with email/password
  app.post('/v1/auth/signup', async (c) => {
    const body = signupSchema.parse(await c.req.json());
    try {
      const user = await authAdapter.createUser({
        email: body.email,
        name: body.name ?? body.email.split('@')[0]!,
        password: body.password,
      });

      // Create session
      const session = await authAdapter.authenticate(body.email, body.password);
      if (!session) return c.json({ error: 'session creation failed' }, 500);

      setCookie(c, options.cookieName, session.token, cookieOptions);
      setCookie(c, CSRF_COOKIE, crypto.randomUUID(), { ...cookieOptions, httpOnly: false });

      return c.json({ userId: user.id, email: user.email, expiresAt: session.expiresAt }, 201);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes('exists') || message.includes('400')) {
        return c.json({ error: 'user already exists' }, 409);
      }
      return c.json({ error: message }, 400);
    }
  });

  // Login with email/password
  app.post('/v1/auth/login', async (c) => {
    const body = loginSchema.parse(await c.req.json());
    const session = await authAdapter.authenticate(body.email, body.password);
    if (!session) return c.json({ error: 'invalid credentials' }, 401);

    setCookie(c, options.cookieName, session.token, cookieOptions);
    setCookie(c, CSRF_COOKIE, crypto.randomUUID(), { ...cookieOptions, httpOnly: false });

    return c.json({ userId: session.userId, expiresAt: session.expiresAt });
  });

  // Logout
  app.post('/v1/auth/logout', async (c) => {
    const token = getCookie(c, options.cookieName);
    if (token) await authAdapter.signOut(token);
    setCookie(c, options.cookieName, '', { maxAge: 0, path: '/' });
    setCookie(c, CSRF_COOKIE, '', { maxAge: 0, path: '/' });
    return c.json({ ok: true });
  });

  // Get current session/user
  app.get('/v1/auth/me', authMiddleware({ adapter: authAdapter, cookieName: options.cookieName }), async (c) => {
    const auth = c.get('auth');
    const roles = options.userRoles ? await options.userRoles(auth.userId) : [];
    return c.json({ userId: auth.userId, expiresAt: auth.expiresAt, roles });
  });

  // Refresh session (token rotation)
  app.post('/v1/auth/refresh', async (c) => {
    const body = refreshSchema.parse(await c.req.json());
    const token = body.refreshToken ?? getCookie(c, options.cookieName);
    if (!token) return c.json({ error: 'no session token' }, 401);

    const session = await authAdapter.session(token);
    if (!session) return c.json({ error: 'invalid or expired session' }, 401);

    // Issue new token with extended expiry
    const newToken = crypto.randomUUID();
    // Note: Real implementation would call authAdapter.rotate(token, newToken)
    // For now, just return the current session
    return c.json({ userId: session.userId, expiresAt: session.expiresAt });
  });

  // OAuth initiate (Google/GitHub)
  app.get('/v1/auth/oauth/:provider', async (c) => {
    const provider = c.req.param('provider');
    if (!['google', 'github'].includes(provider)) {
      return c.json({ error: 'unsupported provider' }, 400);
    }
    // Better Auth handles OAuth flow; redirect to its endpoint
    // This is a placeholder - actual OAuth handled by Better Auth client
    return c.json({ provider, authUrl: `${options.pbUrl}/api/auth/oauth/${provider}` });
  });

  // OAuth callback
  app.get('/v1/auth/oauth/:provider/callback', async (c) => {
    const provider = c.req.param('provider');
    // Better Auth handles callback; this would redirect to web app
    return c.redirect(`${process.env.WEB_URL ?? 'http://localhost:3000'}/${c.req.query('locale') ?? 'id'}/auth/callback`);
  });
}