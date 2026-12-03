import { defaultLocale, locales, type Locale } from './config';
import { localeData } from './locales';

export type SupportedLocale = Locale;

export function getLocaleFromPath(pathname: string): Locale | null {
  for (const locale of locales) {
    if (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)) {
      return locale;
    }
  }
  return null;
}

export function stripLocaleFromPath(pathname: string): string {
  const locale = getLocaleFromPath(pathname);
  if (!locale) return pathname;
  const stripped = pathname.slice(locale.length + 1);
  return stripped === '' ? '/' : stripped;
}

export function buildLocalizedPath(locale: Locale, pathname: string): string {
  const clean = stripLocaleFromPath(pathname);
  return clean === '/' ? `/${locale}/` : `/${locale}${clean}`;
}

export function parseLocale(value: string | null | undefined): Locale | null {
  if (!value) return null;
  return locales.find((locale) => locale === value) ?? null;
}

export function parseLocaleData(value: string | null | undefined): typeof localeData[Locale] | null {
  const locale = parseLocale(value);
  return locale ? localeData[locale] : null;
}

export function getLocaleFromAcceptLanguage(value: string | null | undefined): Locale {
  if (!value) return defaultLocale;
  for (const entry of value.split(',')) {
    const [tag] = entry.split(';');
    const locale = parseLocale(tag?.trim().toLowerCase().split('-')[0]);
    if (locale) return locale;
  }
  return defaultLocale;
}
