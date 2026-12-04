import { Hono } from 'hono';
import PocketBase from 'pocketbase';

interface BootstrapOptions {
  readonly pbUrl: string;
  readonly adminToken: string;
}

export function registerBootstrapRoutes(app: Hono, options: BootstrapOptions): void {
  const { pbUrl, adminToken } = options;

  // Check if bootstrap is needed (no superusers exist)
  async function isBootstrapNeeded(): Promise<boolean> {
    try {
      const pb = new PocketBase(pbUrl);
      // If we have an admin token, use it to check
      if (adminToken) {
        pb.authStore.save(adminToken, null);
        const result = await pb.collection('_superusers').getList(1, 1);
        return result.totalItems === 0;
      }
      // If no admin token, try unauthenticated - will fail if superusers exist (PB requires auth for _superusers)
      const result = await pb.collection('_superusers').getList(1, 1);
      return result.totalItems === 0;
    } catch {
      // If unauthenticated request fails, assume superusers exist and bootstrap is disabled
      return false;
    }
  }

  // POST /v1/bootstrap - One-time superuser creation
  app.post('/v1/bootstrap', async (c) => {
    const needed = await isBootstrapNeeded();
    if (!needed) {
      return c.json({ error: 'Bootstrap already completed. Superuser exists.' }, 409);
    }

    const body = await c.req.json<{
      email?: string;
      password?: string;
      passwordConfirm?: string;
    }>();

    if (!body.email || !body.password) {
      return c.json({ error: 'email and password required' }, 400);
    }
    if (body.password !== body.passwordConfirm) {
      return c.json({ error: 'passwords do not match' }, 400);
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.email)) {
      return c.json({ error: 'invalid email format' }, 400);
    }
    // Minimum password strength
    if (body.password.length < 8) {
      return c.json({ error: 'password must be at least 8 characters' }, 400);
    }

    try {
      const pb = new PocketBase(pbUrl);

      // Create superuser via PocketBase SDK
      // Using create (not upsert) since we already verified none exist
      const superuser = await pb.collection('_superusers').create({
        email: body.email,
        password: body.password,
        passwordConfirm: body.passwordConfirm,
      });

      // Authenticate to get token
      const authData = await pb.collection('_superusers').authWithPassword(body.email, body.password);

      return c.json({
        ok: true,
        user: {
          id: superuser.id,
          email: superuser.email,
        },
        token: authData.token,
      }, 201);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      // Handle PocketBase validation errors
      if (message.includes('already exists') || message.includes('email') && message.includes('taken')) {
        return c.json({ error: 'superuser with this email already exists' }, 409);
      }

      console.error('Bootstrap error:', error);
      return c.json({ error: 'Failed to create superuser', details: message }, 500);
    }
  });

  // GET /v1/bootstrap/status - Check if bootstrap is needed/allowed
  app.get('/v1/bootstrap/status', async (c) => {
    const needed = await isBootstrapNeeded();
    return c.json({ bootstrapNeeded: needed });
  });
}