import { describe, expect, test } from 'bun:test';
import { validateEnv } from './env';
const base = {
  APP_URL: 'http://localhost:3000', API_URL: 'http://localhost:8787',
  DATABASE_PROVIDER: 'pocketbase', AUTH_STORAGE_PROVIDER: 'pocketbase',
  FILE_STORAGE_PROVIDER: 'pocketbase', SEARCH_PROVIDER: 'basic',
  PB_URL_INTERNAL: 'http://pocketbase:8090', BETTER_AUTH_URL: 'http://localhost:8787', MAIL_PROVIDER: 'console',
};
describe('env-canonical', () => {
  test('DATABASE_PROVIDER is accepted as canonical', () => { expect(validateEnv(base).DATABASE_PROVIDER).toBe('pocketbase'); });
  test('missing required variable throws', () => { expect(() => validateEnv({ ...base, APP_URL: undefined })).toThrow('APP_URL'); });
});
