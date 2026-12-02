import type { AuthAdapter, AuthSession } from './adapter';

export async function login(adapter: AuthAdapter, email: string, password: string): Promise<AuthSession | null> {
  return adapter.authenticate(email, password);
}

export async function logout(adapter: AuthAdapter, token: string): Promise<void> {
  await adapter.signOut(token);
}

export async function refresh(adapter: AuthAdapter, token: string): Promise<AuthSession | null> {
  return adapter.session(token);
}
