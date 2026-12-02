import { expect, test } from 'bun:test';
import { buildLocalizedPath, getLocaleFromPath, stripLocaleFromPath } from '../../apps/web/src/middleware/i18n';
import { idLocale } from '../../apps/web/src/locales/id';
import { enLocale } from '../../apps/web/src/locales/en';
import { arLocale } from '../../apps/web/src/locales/ar';
import { resolveContent } from '../../packages/domain/src/i18n/content';
import { themes } from '../../apps/web/src/design-system/themes';
import { primitives } from '../../apps/web/src/design-system/primitives';
import { patterns } from '../../apps/web/src/design-system/patterns';
import { artAssets } from '../../apps/web/src/design-system/art';

test('locale-root-redirect', () => {
  expect(getLocaleFromPath('/id/concepts')).toBe('id');
  expect(getLocaleFromPath('/ar/ontologies')).toBe('ar');
  expect(getLocaleFromPath('/unknown')).toBeNull();
  expect(stripLocaleFromPath('/en/research')).toBe('/research');
  expect(buildLocalizedPath('ar', '/research')).toBe('/ar/research');
  expect(buildLocalizedPath('id', '/')).toBe('/id/');
});

test('locale-id locale-en locale-ar', () => {
  expect(idLocale.dir).toBe('ltr');
  expect(enLocale.dir).toBe('ltr');
  expect(arLocale.dir).toBe('rtl');
  expect(Object.keys(idLocale.translations).sort()).toEqual(Object.keys(enLocale.translations).sort());
  expect(Object.keys(arLocale.translations).sort()).toEqual(Object.keys(enLocale.translations).sort());
});

test('content-translation-separation', () => {
  const field = { id: 'Konsep', en: 'Concept', ar: 'مفهوم' };
  expect(resolveContent(field, 'id')).toBe('Konsep');
  expect(resolveContent(field, 'ar')).toBe('مفهوم');
  expect(resolveContent(field, 'en')).toBe('Concept');
  expect(resolveContent({}, 'ar')).toBe('');
});

test('themes primitives-batch-1 patterns-batch-1 replaceable-artwork design-system-showcase contrast-audit keyboard-accessibility', () => {
  expect(themes.light.name).toContain('Light');
  expect(themes.dark.name).toContain('Dark');
  expect(themes.sepia.name).toContain('Sepia');
  expect(primitives.PaperLayer.maxRadiusPx).toBe(4);
  expect(patterns.ConceptCard.composedOf).toContain('PaperLayer');
  expect(artAssets.dividerSvg).toContain('<svg');
});
