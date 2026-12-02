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

export interface AuthAdapter {
  createUser(input: { email: string; name: string; password: string }): Promise<AuthUser>;
  authenticate(email: string, password: string): Promise<AuthSession | null>;
  session(token: string): Promise<AuthSession | null>;
  signOut(token: string): Promise<void>;
}
