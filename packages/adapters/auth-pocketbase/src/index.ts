export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly role: string;
}

export interface AuthSession {
  readonly token: string;
  readonly userId: string;
  readonly expiresAt: string;
}

export interface AuthStoreLike {
  createUser(input: { email: string; name: string }): Promise<AuthUser>;
  findUserByEmail(email: string): Promise<AuthUser | null>;
  createSession(userId: string): Promise<AuthSession>;
  findSession(token: string): Promise<AuthSession | null>;
  deleteSession(token: string): Promise<void>;
}

export interface PasswordAccount {
  readonly userId: string;
  readonly hash: string;
}

export interface AuthPocketBaseOptions {
  readonly provider?: string;
  readonly hashPassword: (password: string) => Promise<string>;
  readonly verifyPassword: (password: string, hash: string) => Promise<boolean>;
  readonly now?: () => string;
}

export interface AuthPocketBaseAdapter {
  readonly provider: string;
  createUser(input: { email: string; name: string; password: string }): Promise<AuthUser>;
  authenticate(email: string, password: string): Promise<AuthSession | null>;
  session(token: string): Promise<AuthSession | null>;
  signOut(token: string): Promise<void>;
}

export function createAuthPocketBaseAdapter(
  store: AuthStoreLike,
  options: AuthPocketBaseOptions,
): AuthPocketBaseAdapter {
  const accounts = new Map<string, PasswordAccount>();
  const sessions = new Map<string, AuthSession>();
  const ttlMs = 1000 * 60 * 60 * 24;
  const now = options.now ?? (() => new Date().toISOString());
  return {
    provider: options.provider ?? 'pocketbase',
    createUser: async (input) => {
      if (!input.email || !input.password) throw new Error('email and password required');
      const existing = await store.findUserByEmail(input.email);
      if (existing) throw new Error('user already exists');
      const user = await store.createUser({ email: input.email, name: input.name });
      accounts.set(user.id, { userId: user.id, hash: await options.hashPassword(input.password) });
      return user;
    },
    authenticate: async (email, password) => {
      const user = await store.findUserByEmail(email);
      const account = user ? accounts.get(user.id) : undefined;
      if (!user || !account || !(await options.verifyPassword(password, account.hash))) return null;
      const session = await store.createSession(user.id);
      sessions.set(session.token, session);
      return session;
    },
    session: async (token) => {
      const cached = sessions.get(token) ?? await store.findSession(token);
      if (!cached) return null;
      if (Date.parse(cached.expiresAt) <= Date.parse(now())) {
        await store.deleteSession(token);
        sessions.delete(token);
        return null;
      }
      return cached;
    },
    signOut: async (token) => {
      await store.deleteSession(token);
      sessions.delete(token);
    },
  };
}
