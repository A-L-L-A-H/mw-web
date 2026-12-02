import type { AuthAdapter } from './adapter';

export interface SignupInput {
  readonly email: string;
  readonly name: string;
  readonly password: string;
}

export async function signup(adapter: AuthAdapter, input: SignupInput) {
  const user = await adapter.createUser(input);
  return { userId: user.id, email: user.email };
}

export async function compensateSignup(adapter: AuthAdapter, userId: string): Promise<void> {
  if (!userId) throw new Error('userId required for compensating cleanup');
  await adapter.signOut(userId);
}
