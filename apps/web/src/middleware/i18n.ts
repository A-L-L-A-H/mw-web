export {
  buildLocalizedPath,
  defaultLocale,
  getLocaleFromAcceptLanguage,
  getLocaleFromPath,
  locales,
  parseLocale,
  stripLocaleFromPath,
  type Locale,
  type SupportedLocale,
} from '@allah-com/i18n';

import { getLocaleFromPath, locales, parseLocale } from '@allah-com/i18n';
import type { SupportedLocale } from '@allah-com/i18n';

export const SUPPORTED_LOCALES = locales as readonly SupportedLocale[];
