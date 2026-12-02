import type { AuthAdapter } from './adapter';

export interface AuthRuntime {
  readonly adapter: AuthAdapter;
  readonly cookieName: string;
}

let runtime: AuthRuntime | null = null;

export function configureAuth(next: AuthRuntime): void {
  runtime = next;
}

export function getAuth(): AuthRuntime {
  if (!runtime) throw new Error('auth runtime is not configured');
  return runtime;
}

export const SESSION_COOKIE = 'allah_session';
export const CSRF_COOKIE = 'allah_csrf';
