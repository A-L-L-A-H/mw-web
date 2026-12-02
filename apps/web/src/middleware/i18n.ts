export const SUPPORTED_LOCALES = ['id', 'en', 'ar'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: SupportedLocale = 'id';

export function getLocaleFromPath(pathname: string): SupportedLocale | null {
  for (const loc of SUPPORTED_LOCALES) {
    if (pathname === `/${loc}` || pathname.startsWith(`/${loc}/`)) {
      return loc;
    }
  }
  return null;
}

export function stripLocaleFromPath(pathname: string): string {
  const loc = getLocaleFromPath(pathname);
  if (!loc) return pathname;
  const stripped = pathname.replace(new RegExp(`^/${loc}`), '');
  return stripped === '' ? '/' : stripped;
}

export function buildLocalizedPath(locale: SupportedLocale, pathname: string): string {
  const clean = stripLocaleFromPath(pathname);
  return clean === '/' ? `/${locale}/` : `/${locale}${clean}`;
}
