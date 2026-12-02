import { describe, expect, test } from 'bun:test';
import { isAllowed } from '../../apps/api/src/middleware/policy';
import { serializeClearedSessionCookie, serializeSessionCookie } from '../../apps/api/src/auth/cookies';
import { issueCsrfToken, validCsrfToken } from '../../apps/api/src/middleware/csrf';
import { rateLimit } from '../../apps/api/src/middleware/rate-limit-auth';
import { PERMISSIONS, ROLES, ROLE_PERMISSIONS } from '../../packages/authorization/src/index';
import {
  resetTemplateAR, resetTemplateEN, resetTemplateID,
  verifyTemplateAR, verifyTemplateEN, verifyTemplateID,
} from '../../packages/mail/src/index';

describe('RBAC policy', () => {
  test('has 8 roles and 34 permissions', () => {
    expect(ROLES.length).toBe(8);
    expect(PERMISSIONS.length).toBe(34);
  });

  test('denies unknown permissions, missing roles, and expired sessions', () => {
    expect(isAllowed({ role: 'SUPER_ADMIN' }, 'unknown.permission')).toBe(false);
    expect(isAllowed({}, 'concepts.read')).toBe(false);
    expect(isAllowed({ role: 'ADMIN', sessionExpired: true }, 'admin.audit.read')).toBe(false);
    expect(isAllowed(null, 'concepts.read')).toBe(false);
  });

  test('enforces default deny for member admin access', () => {
    expect(isAllowed({ role: 'MEMBER' }, 'admin.audit.read')).toBe(false);
    expect(isAllowed({ role: 'ADMIN' }, 'admin.audit.read')).toBe(true);
    expect(isAllowed({ role: 'SUPER_ADMIN' }, 'admin.roles.manage')).toBe(true);
  });

  test('every configured role permission is in the canonical permission list', () => {
    for (const granted of Object.values(ROLE_PERMISSIONS)) {
      for (const permission of granted) expect(PERMISSIONS).toContain(permission as never);
    }
  });
});

describe('session cookies', () => {
  test('uses HttpOnly, SameSite, Path, expiry, and Secure when configured', () => {
    const cookie = serializeSessionCookie({ token: 'abc 123', secure: true, maxAge: 3600 });
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('Max-Age=3600');
    expect(cookie).toContain('abc%20123');
  });

  test('clears session with Max-Age=0', () => {
    expect(serializeClearedSessionCookie(true)).toContain('Max-Age=0');
  });
});

describe('CSRF', () => {
  test('issues and validates a signed token', () => {
    const token = issueCsrfToken('secret', 'session-1');
    expect(validCsrfToken('secret', 'session-1', token)).toBe(true);
    expect(validCsrfToken('secret', 'session-2', token)).toBe(false);
    expect(validCsrfToken('secret', 'session-1', undefined)).toBe(false);
  });
});

describe('auth rate limiting', () => {
  test('returns 429-equivalent denial with Retry-After after threshold', () => {
    const first = rateLimit('login:ip', 2, 1000, 0);
    const second = rateLimit('login:ip', 2, 1000, 10);
    const third = rateLimit('login:ip', 2, 1000, 20);
    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
    expect(third.retryAfter).toBeGreaterThan(0);
  });
});

describe('localized mail templates', () => {
  test('has ID/EN/AR verification and reset templates with RTL Arabic', () => {
    for (const template of [verifyTemplateID, verifyTemplateEN, resetTemplateID, resetTemplateEN]) {
      expect(template.dir).toBe('ltr');
      expect(template.subject.length).toBeGreaterThan(0);
    }
    expect(verifyTemplateAR.dir).toBe('rtl');
    expect(resetTemplateAR.dir).toBe('rtl');
  });
});
