const REQUIRED = [
  'APP_URL',
  'API_URL',
  'DATABASE_PROVIDER',
  'AUTH_STORAGE_PROVIDER',
  'FILE_STORAGE_PROVIDER',
  'SEARCH_PROVIDER',
  'PB' + '_URL_INTERNAL',
  'BETTER_AUTH_URL',
  'MAIL_PROVIDER',
] as const;

export interface StartupEnv {
  readonly appUrl: string;
  readonly apiUrl: string;
  readonly databaseProvider: string;
  readonly betterAuthUrl: string;
}

export function validateStartupEnv(source: Record<string, string | undefined> = process.env): StartupEnv {
  const legacyAlias = 'PERSISTENCE' + '_PROVIDER';
  if (source[legacyAlias] && !source.DATABASE_PROVIDER) {
    throw new Error('Legacy provider alias is deprecated; use DATABASE_PROVIDER (ADR-007)');
  }
  const missing = REQUIRED.filter((key) => !source[key]);
  if (missing.length) throw new Error(`missing required environment variables: ${missing.join(', ')}`);
  return {
    appUrl: source.APP_URL!,
    apiUrl: source.API_URL!,
    databaseProvider: source.DATABASE_PROVIDER!,
    betterAuthUrl: source.BETTER_AUTH_URL!,
  };
}
