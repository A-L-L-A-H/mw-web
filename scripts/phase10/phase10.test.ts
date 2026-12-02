import { expect, test } from 'bun:test';
import { validateStartupEnv } from '../../apps/api/src/env';
import { corsHeaders, isAllowedOrigin } from '../../apps/api/src/middleware/cors';
import { securityHeaders } from '../../apps/api/src/middleware/headers';
import { createApiRateLimiter } from '../../apps/api/src/middleware/rate-limit-api';
import { validCsrfToken } from '../../apps/api/src/middleware/csrf';

const baseEnv = {
  APP_URL: 'http://localhost:3000',
  API_URL: 'http://localhost:8787',
  DATABASE_PROVIDER: 'pocketbase',
  AUTH_STORAGE_PROVIDER: 'pocketbase',
  FILE_STORAGE_PROVIDER: 'console',
  SEARCH_PROVIDER: 'basic',
  PB_URL_INTERNAL: 'http://localhost:8090',
  BETTER_AUTH_URL: 'http://localhost:3000',
  MAIL_PROVIDER: 'console',
};

test('startup environment validation', () => {
  expect(validateStartupEnv(baseEnv).databaseProvider).toBe('pocketbase');
  expect(() => validateStartupEnv({ ...baseEnv, DATABASE_PROVIDER: undefined })).toThrow();
  expect(() => validateStartupEnv({ ...baseEnv, PERSISTENCE_PROVIDER: 'pocketbase', DATABASE_PROVIDER: undefined })).toThrow(/ADR-007/);
});

test('cors and security headers', () => {
  const policy = { allowedOrigins: ['http://localhost:3000'], allowCredentials: true };
  expect(isAllowedOrigin(policy, 'http://localhost:3000')).toBe(true);
  expect(isAllowedOrigin(policy, 'https://evil.example')).toBe(false);
  expect(corsHeaders(policy, 'https://evil.example')).toEqual({});
  expect(corsHeaders(policy, 'http://localhost:3000')['Access-Control-Allow-Credentials']).toBe('true');
  expect(securityHeaders['X-Frame-Options']).toBe('DENY');
});

test('api rate limiting', () => {
  const limit = createApiRateLimiter(2, 1000);
  expect(limit('ip', 0).allowed).toBe(true);
  expect(limit('ip', 10).allowed).toBe(true);
  expect(limit('ip', 20).allowed).toBe(false);
});

test('api csrf', () => {
  const token = 'a'.repeat(64);
  expect(validCsrfToken('secret', 'session', token)).toBe(false);
});
