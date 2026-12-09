import type { Hono } from 'hono';
import { setCookie } from 'hono/cookie';
import PocketBase from 'pocketbase';
import type { AuthAdapter } from '../auth/adapter';
import { CSRF_COOKIE } from '../auth';

interface BootstrapOptions {
  readonly pbUrl: string;
  readonly adminToken: string;
  readonly authAdapter: AuthAdapter;
  readonly cookieName: string;
  readonly cookieDomain?: string;
  readonly userRoles?: (userId: string) => Promise<readonly string[]>;
}

interface PBOptions {
  readonly pbUrl: string;
  readonly adminToken: string;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function adminClient(options: PBOptions): PocketBase {
  const pb = new PocketBase(options.pbUrl);
  if (options.adminToken) pb.authStore.save(options.adminToken, null);
  return pb;
}

async function hasCollection(pb: PocketBase, name: string): Promise<boolean> {
  try {
    await pb.collection(name).getList(1, 1);
    return true;
  } catch {
    return false;
  }
}

/**
 * Reports whether first-run app onboarding is still available.
 *
 * PocketBase superusers are bootstrapped by the container entrypoint and cannot
 * be created through the public REST API. Onboarding creates the first *app*
 * user and grants it the ADMIN role, so it is closed once an ADMIN exists.
 */
async function isBootstrapNeeded(pb: PocketBase): Promise<boolean> {
  if (!(await hasCollection(pb, 'users'))) return false;
  if (!(await hasCollection(pb, 'roles'))) return false;

  try {
    const roles = await pb.collection('roles').getFullList({ filter: 'name = "ADMIN"' });
    const adminRole = roles[0];
    if (!adminRole) return false;

    const assignments = await pb.collection('user_roles').getList(1, 1, {
      filter: `role = "${String(adminRole.id).replace(/"/g, '\\"')}"`,
    });
    return assignments.totalItems === 0;
  } catch {
    return false;
  }
}

export function registerBootstrapRoutes(app: Hono, options: BootstrapOptions): void {
  const pbOptions: PBOptions = { pbUrl: options.pbUrl, adminToken: options.adminToken };

  app.get('/v1/bootstrap/status', async (c) => {
    if (!options.adminToken) {
      return c.json({ bootstrapNeeded: false, reason: 'admin token unavailable' }, 503);
    }
    try {
      const needed = await isBootstrapNeeded(adminClient(pbOptions));
      return c.json({ bootstrapNeeded: needed });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return c.json({ bootstrapNeeded: false, reason: message }, 503);
    }
  });

  app.post('/v1/bootstrap', async (c) => {
    if (!options.adminToken) {
      return c.json({ error: 'admin token unavailable' }, 503);
    }

    const body = await c.req.json<{
      email?: string;
      name?: string;
      password?: string;
      passwordConfirm?: string;
    }>();

    const email = body.email?.trim().toLowerCase();
    const name = body.name?.trim() || email?.split('@')[0];
    if (!email || !emailPattern.test(email) || !name || !body.password) {
      return c.json({ error: 'valid email, name and password are required' }, 400);
    }
    if (body.password.length < 8 || body.password.length > 128) {
      return c.json({ error: 'password must be between 8 and 128 characters' }, 400);
    }
    if (body.passwordConfirm !== undefined && body.password !== body.passwordConfirm) {
      return c.json({ error: 'passwords do not match' }, 400);
    }

    const pb = adminClient(pbOptions);
    try {
      if (!(await isBootstrapNeeded(pb))) {
        return c.json({ error: 'onboarding already completed' }, 409);
      }

      const user = await options.authAdapter.createUser({
        email,
        name,
        password: body.password,
      });

      const roles = await pb.collection('roles').getFullList({ filter: 'name = "ADMIN"' });
      const adminRole = roles[0];
      if (!adminRole) {
        return c.json({ error: 'ADMIN role is not seeded; run PocketBase migrations' }, 503);
      }

      const profile = await pb.collection('member_profiles').create({
        public_id: crypto.randomUUID(),
        display_name: name,
        user: user.id,
        locale: 'id',
      });
      await pb.collection('user_roles').create({
        member: String(profile.id),
        role: String(adminRole.id),
      });

      const session = await options.authAdapter.authenticate(email, body.password);
      if (!session) return c.json({ error: 'session creation failed' }, 500);

      const resolvedRoles = options.userRoles
        ? await options.userRoles(session.userId)
        : ['ADMIN'];

      const isSecure = options.pbUrl.startsWith('https://');
      const cookieOptions = {
        httpOnly: true,
        secure: isSecure,
        sameSite: 'lax' as const,
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
        ...(options.cookieDomain ? { domain: options.cookieDomain } : {}),
      };
      setCookie(c, options.cookieName, session.token, cookieOptions);
      setCookie(c, CSRF_COOKIE, crypto.randomUUID(), { ...cookieOptions, httpOnly: false });

      return c.json({
        ok: true,
        userId: session.userId,
        email,
        roles: resolvedRoles,
        expiresAt: session.expiresAt,
      }, 201);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/existing|already|400/i.test(message)) {
        return c.json({ error: 'an account with this email already exists' }, 409);
      }
      console.error('Bootstrap error:', error);
      return c.json({ error: 'failed to create administrator', details: message }, 500);
    }
  });
}
