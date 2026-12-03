import PocketBase from 'pocketbase';
import { betterAuth } from 'better-auth';
import { pocketBaseAdapter } from 'pocketbase-better-auth';

export interface PocketBaseAuthOptions {
  readonly endpoint: string;
  readonly adminToken: string;
  readonly collection?: string;
}

export interface BetterAuthConfig {
  readonly appName: string;
  readonly secret: string;
  readonly baseURL: string;
  readonly pocketbase: {
    readonly endpoint: string;
    readonly adminToken: string;
    readonly authCollection?: string;
  };
  readonly emailAndPassword?: {
    readonly enabled?: boolean;
    readonly requireEmailVerification?: boolean;
  };
  readonly socialProviders?: {
    readonly google?: { readonly clientId: string; readonly clientSecret: string };
    readonly github?: { readonly clientId: string; readonly clientSecret: string };
  };
  readonly session?: {
    readonly expiresIn?: number;
    readonly updateAge?: number;
  };
}

/** Caveat: the community adapter expects Better Auth's singular user/session/account/verification collections. */
export function createBetterAuth(config: BetterAuthConfig) {
  const pb = new PocketBase(config.pocketbase.endpoint);
  pb.authStore.save(config.pocketbase.adminToken, null);

  const emailAndPassword = config.emailAndPassword ?? { enabled: true, requireEmailVerification: false };
  const social = config.socialProviders ?? {};

  const auth = betterAuth({
    appName: config.appName,
    secret: config.secret,
    baseURL: config.baseURL,
    database: pocketBaseAdapter({ pb, usePlural: false, debugLogs: false }),
    emailAndPassword: {
      enabled: emailAndPassword.enabled ?? true,
      requireEmailVerification: emailAndPassword.requireEmailVerification ?? false,
      autoSignIn: true,
    },
    socialProviders: {
      ...(social.google ? { google: { clientId: social.google.clientId, clientSecret: social.google.clientSecret } } : {}),
      ...(social.github ? { github: { clientId: social.github.clientId, clientSecret: social.github.clientSecret } } : {}),
    },
    session: {
      expiresIn: config.session?.expiresIn ?? 60 * 60 * 24 * 7,
      updateAge: config.session?.updateAge ?? 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 60 * 5 },
    },
    user: {
      additionalFields: {
        role: { type: 'string', defaultValue: 'MEMBER', required: false },
        publicId: { type: 'string', required: false },
      },
    },
    advanced: {
      useSecureCookies: config.baseURL.startsWith('https://'),
      cookiePrefix: 'allah-com',
    },
  });

  return { auth, pb };
}

let authInstance: ReturnType<typeof createBetterAuth>['auth'] | null = null;

export function initializeBetterAuth(config: BetterAuthConfig) {
  authInstance = createBetterAuth(config).auth;
  return authInstance;
}

export function getAuth() {
  if (!authInstance) throw new Error('Better Auth not initialized. Call initializeBetterAuth first.');
  return authInstance;
}

export const legacyAuthAdapterUnavailable: () => never = () => {
  throw new Error('Not implemented: use the existing PB auth adapter in apps/api until C.2 sync lands.');
};

export type AuthAdapter = (typeof import('../../../adapters/auth-pocketbase/src/index'))['createAuthPocketBaseAdapter'] extends (...args: never[]) => infer R ? R : never;
export type { AuthSession, AuthUser } from '../../../adapters/auth-pocketbase/src/index';
