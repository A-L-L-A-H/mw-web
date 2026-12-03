import Client from 'pocketbase';
import type { AuthAdapter, AuthSession, AuthUser } from './adapter';

interface PocketBaseAuthOptions {
  readonly endpoint: string;
  readonly adminToken: string;
  readonly collection?: string;
}

interface PBAuthRecord {
  id: string;
  email: string;
  name?: string;
  public_id?: string;
  role?: string;
  token?: string;
}

// PocketBase auth collection handles password hashing/salting and JWT sessions.
// This adapter delegates credential verification to PB and maps to the local AuthAdapter contract.
export function createPocketBaseAuthAdapter(options: PocketBaseAuthOptions): AuthAdapter {
  const collectionName = options.collection ?? 'users';
  const admin = new Client(options.endpoint);
  admin.authStore.save(options.adminToken, null);

  const anonymous = new Client(options.endpoint);

  const mapUser = (record: PBAuthRecord): AuthUser => ({
    id: String(record.id),
    email: String(record.email),
    name: String(record.name ?? record.email ?? ''),
    role: String(record.role ?? 'MEMBER'),
  });

  return {
    async createUser(input) {
      if (!input.email || !input.password) throw new Error('email and password required');
      const record = await admin.collection(collectionName).create({
        email: input.email,
        password: input.password,
        passwordConfirm: input.password,
        name: input.name,
        public_id: crypto.randomUUID(),
      }) as unknown as PBAuthRecord;
      return mapUser(record);
    },

    async authenticate(email, password) {
      try {
        const result = await anonymous.collection(collectionName).authWithPassword(email, password);
        const record = result.record as unknown as PBAuthRecord;
        const token = result.token;
        if (!token) return null;
        return {
          token,
          userId: record.id,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        } satisfies AuthSession;
      } catch {
        return null;
      }
    },

    async session(token) {
      if (!token) return null;
      try {
        const client = new Client(options.endpoint);
        client.authStore.save(token, null);
        const result = await client.collection(collectionName).authRefresh();
        const record = result.record as unknown as PBAuthRecord;
        return {
          token: result.token || token,
          userId: record.id,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        } satisfies AuthSession;
      } catch {
        return null;
      }
    },

    async signOut(token) {
      if (!token) return;
      const client = new Client(options.endpoint);
      client.authStore.save(token, null);
      try {
        await client.collection(collectionName).authRefresh();
        client.authStore.clear();
      } catch {
        // Expired or invalid token is already signed out.
      }
    },
  };
}
