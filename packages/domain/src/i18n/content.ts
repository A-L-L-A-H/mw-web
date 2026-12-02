export type SupportedContentLocale = 'id' | 'en' | 'ar';

export interface MultilingualContentField {
  readonly id: string;
  readonly en: string;
  readonly ar?: string;
  readonly idText?: string;
}

export function resolveContent(
  field: Record<string, string | undefined>,
  locale: SupportedContentLocale,
  fallback: SupportedContentLocale = 'en',
): string {
  return field[locale] ?? field[fallback] ?? field.en ?? Object.values(field).find(Boolean) ?? '';
}
