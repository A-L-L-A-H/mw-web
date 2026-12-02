import { describe, expect, test } from 'bun:test';
import {
  buildLocalizedPath,
  defaultLocale,
  formatDate,
  formatNumber,
  formatRelativeTime,
  getLocaleFromPath,
  locales,
  rtlLocales,
  translate,
} from './index';

describe('i18n package', () => {
  test('exposes the supported locale matrix', () => {
    expect(locales).toEqual(['id', 'en', 'ar']);
    expect(defaultLocale).toBe('id');
    expect(rtlLocales).toEqual(['ar']);
  });

  test('routes are locale-prefixed without double prefixes', () => {
    expect(getLocaleFromPath('/en/concepts')).toBe('en');
    expect(buildLocalizedPath('ar', '/concepts')).toBe('/ar/concepts');
    expect(buildLocalizedPath('ar', '/id/concepts')).toBe('/ar/concepts');
    expect(buildLocalizedPath('id', '/')).toBe('/id/');
  });

  test('translations are typed and interpolated', () => {
    expect(translate('id', 'nav.home')).toBe('Beranda');
    expect(translate('ar', 'nav.home')).toBe('الرئيسية');
  });

  test('formatters honor the requested locale', () => {
    const date = new Date(Date.UTC(2026, 0, 2, 12, 0, 0));
    expect(formatDate(date, { locale: 'en', numberingSystem: 'latn' }, { timeZone: 'UTC' })).toContain('2026');
    expect(formatNumber(1234.5, { locale: 'en', numberingSystem: 'latn' })).toBe('1,234.5');
    expect(formatRelativeTime({ value: -1, unit: 'day' }, { locale: 'en' })).toContain('yesterday');
  });
});
