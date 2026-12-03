import type { Context, MiddlewareHandler } from 'hono';
import { getCookie } from 'hono/cookie';
import type { AuthAdapter } from '../auth/adapter';
import { ROLE_PERMISSIONS } from '@allah-com/authorization';
import { isAllowed } from './policy';

export interface AuthMiddlewareOptions {
  readonly adapter: AuthAdapter;
  readonly cookieName: string;
  readonly sessionTtlMs?: number;
  readonly checkPermission?: (userId: string, permission: string) => Promise<boolean>;
  readonly userRoles?: (userId: string) => Promise<readonly string[]>;
}

export interface AuthContext {
  readonly userId: string;
  readonly sessionToken: string;
  readonly expiresAt: string;
}

function unauthorized(c: Context) {
  return c.json({ error: 'unauthorized', code: 'AUTH_REQUIRED' }, 401);
}

function forbidden(c: Context, code: string) {
  return c.json({ error: 'forbidden', code }, 403);
}

export function authMiddleware(options: AuthMiddlewareOptions): MiddlewareHandler {
  return async (c, next) => {
    const token = getCookie(c, options.cookieName);
    if (!token) return unauthorized(c);
    const session = await options.adapter.session(token);
    if (!session) return unauthorized(c);
    c.set('auth', { userId: session.userId, sessionToken: token, expiresAt: session.expiresAt } satisfies AuthContext);
    await next();
  };
}

export function requirePermission(permission: string, options: AuthMiddlewareOptions): MiddlewareHandler {
  return async (c, next) => {
    const auth = c.get('auth') as AuthContext | undefined;
    if (!auth) return unauthorized(c);
    if (options.checkPermission) {
      if (!(await options.checkPermission(auth.userId, permission))) return forbidden(c, 'PERMISSION_DENIED');
      await next();
      return;
    }
    // Static role matrix: a session may hold several roles; any of them granting the
    // permission is enough. Unknown roles (e.g. the legacy PB "VIEWER") are ignored so
    // the user falls back to the MEMBER baseline instead of being silently denied.
    const roles = options.userRoles ? await options.userRoles(auth.userId) : [];
    const knownRoles = roles.filter((role) => role in ROLE_PERMISSIONS);
    const effectiveRoles = knownRoles.length > 0 ? knownRoles : ['MEMBER'];
    const allowed = effectiveRoles.some((role) => isAllowed({ role }, permission));
    if (!allowed) return forbidden(c, 'PERMISSION_DENIED');
    await next();
  };
}

export function requireRole(role: string, options: AuthMiddlewareOptions): MiddlewareHandler {
  return async (c, next) => {
    const auth = c.get('auth') as AuthContext | undefined;
    if (!auth) return unauthorized(c);
    const roles = options.userRoles ? await options.userRoles(auth.userId) : [];
    if (!roles.includes(role)) return forbidden(c, 'ROLE_DENIED');
    await next();
  };
}
