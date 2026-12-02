import { createHmac, timingSafeEqual } from 'node:crypto';

export function issueCsrfToken(secret: string, sessionId: string): string {
  return createHmac('sha256', secret).update(sessionId).digest('hex');
}

export function validCsrfToken(secret: string, sessionId: string, token: string | undefined): boolean {
  if (!token) return false;
  const expected = Buffer.from(issueCsrfToken(secret, sessionId), 'hex');
  const actual = Buffer.from(token, 'hex');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
