export interface FormatOptions {
  readonly locale: string;
  readonly numberingSystem?: 'latn' | 'arab';
}

export interface RelativeTimeInput {
  readonly value: number;
  readonly unit: Intl.RelativeTimeFormatUnit;
}

export function formatDate(
  date: Date | number,
  options: FormatOptions,
  formatOptions: Intl.DateTimeFormatOptions = {},
): string {
  return new Intl.DateTimeFormat(options.locale, {
    ...formatOptions,
    ...(options.numberingSystem ? { numberingSystem: options.numberingSystem } : {}),
  }).format(date);
}

export function formatNumber(
  value: number,
  options: FormatOptions,
  formatOptions: Intl.NumberFormatOptions = {},
): string {
  return new Intl.NumberFormat(options.locale, {
    ...formatOptions,
    ...(options.numberingSystem ? { numberingSystem: options.numberingSystem } : {}),
  }).format(value);
}

export function formatRelativeTime(input: RelativeTimeInput, options: Omit<FormatOptions, 'numberingSystem'>): string {
  return new Intl.RelativeTimeFormat(options.locale, { numeric: 'auto' }).format(input.value, input.unit);
}
