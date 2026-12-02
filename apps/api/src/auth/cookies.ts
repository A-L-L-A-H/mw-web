export interface SessionCookieOptions {
  readonly token: string;
  readonly secure: boolean;
  readonly maxAge: number;
}

export function serializeSessionCookie(options: SessionCookieOptions): string {
  if (!options.token) throw new Error('session token required');
  return [
    'allah_session=' + encodeURIComponent(options.token),
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    options.secure ? 'Secure' : '',
    'Max-Age=' + Math.max(0, Math.floor(options.maxAge)),
  ].filter(Boolean).join('; ');
}

export function serializeClearedSessionCookie(secure: boolean): string {
  return [
    'allah_session=',
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    secure ? 'Secure' : '',
    'Max-Age=0',
  ].filter(Boolean).join('; ');
}
