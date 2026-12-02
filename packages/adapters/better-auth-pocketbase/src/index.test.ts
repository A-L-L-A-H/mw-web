import { describe, expect, test } from 'bun:test';
import { createAuthPocketBaseAdapter, type AuthStoreLike } from './index';

function store(): AuthStoreLike & { users: Map<string, { email: string; name: string }> } {
  const users = new Map<string, { email: string; name: string }>();
  let next = 1;
  return {
    users,
    createUser: async (input) => {
      const id = `user-${next++}`;
      users.set(id, input);
      return { id, email: input.email, name: input.name, role: 'member' };
    },
    findUserByEmail: async (email) => {
      for (const [id, user] of users) {
        if (user.email === email) return { id, ...user, role: 'member' };
      }
      return null;
    },
    createSession: async (userId) => ({ token: `token-${userId}`, userId, expiresAt: '2099-01-01T00:00:00.000Z' }),
    findSession: async () => null,
    deleteSession: async () => {},
  };
}

describe('auth-pocketbase-adapter', () => {
  test('creates a user and authenticates with a password', async () => {
    const adapter = createAuthPocketBaseAdapter(store(), {
      hashPassword: async (p) => `hash:${p}`,
      verifyPassword: async (p, h) => h === `hash:${p}`,
    });
    const user = await adapter.createUser({ email: 'member@example.test', name: 'Member', password: 'secret' });
    expect(user.email).toBe('member@example.test');
    const session = await adapter.authenticate('member@example.test', 'secret');
    expect(session?.userId).toBe(user.id);
  });

  test('rejects wrong password and rejects duplicate user', async () => {
    const adapter = createAuthPocketBaseAdapter(store(), {
      hashPassword: async (p) => `hash:${p}`,
      verifyPassword: async (p, h) => h === `hash:${p}`,
    });
    await adapter.createUser({ email: 'a@example.test', name: 'A', password: 'secret' });
    expect(await adapter.authenticate('a@example.test', 'wrong')).toBeNull();
    let duplicate = false;
    try { await adapter.createUser({ email: 'a@example.test', name: 'A', password: 'secret' }); } catch { duplicate = true; }
    expect(duplicate).toBe(true);
  });

  test('expires stale sessions', async () => {
    const adapter = createAuthPocketBaseAdapter(store(), {
      hashPassword: async (p) => `hash:${p}`,
      verifyPassword: async (p, h) => h === `hash:${p}`,
      now: () => '2100-01-01T00:00:00.000Z',
    });
    const user = await adapter.createUser({ email: 'b@example.test', name: 'B', password: 'secret' });
    const session = await adapter.authenticate('b@example.test', 'secret');
    expect(session).not.toBeNull();
    expect(await adapter.session(session!.token)).toBeNull();
  });
});
