export type ProviderValue = 'pocketbase' | 'console' | 'basic';

export interface Env {
  readonly APP_URL: string;
  readonly API_URL: string;
  readonly DATABASE_PROVIDER: ProviderValue;
  readonly AUTH_STORAGE_PROVIDER: ProviderValue;
  readonly FILE_STORAGE_PROVIDER: ProviderValue;
  readonly SEARCH_PROVIDER: ProviderValue;
  readonly PB_URL_INTERNAL: string;
  readonly BETTER_AUTH_URL: string;
  readonly MAIL_PROVIDER: ProviderValue;
}

const REQUIRED: readonly (keyof Env)[] = [
  'APP_URL', 'API_URL', 'DATABASE_PROVIDER', 'AUTH_STORAGE_PROVIDER',
  'FILE_STORAGE_PROVIDER', 'SEARCH_PROVIDER', 'PB_URL_INTERNAL',
  'BETTER_AUTH_URL', 'MAIL_PROVIDER',
];

export function validateEnv(source: Record<string, string | undefined> = process.env): Env {
  const missing = REQUIRED.filter((key) => !source[key]);
  if (missing.length) throw new Error(`missing required environment variables: ${missing.join(', ')}`);
  if (source.PERSISTENCE_PROVIDER && !source.DATABASE_PROVIDER) {
    throw new Error('PERSISTENCE_PROVIDER is deprecated; use DATABASE_PROVIDER (ADR-007)');
  }
  return {
    APP_URL: source.APP_URL!, API_URL: source.API_URL!,
    DATABASE_PROVIDER: source.DATABASE_PROVIDER as ProviderValue,
    AUTH_STORAGE_PROVIDER: source.AUTH_STORAGE_PROVIDER as ProviderValue,
    FILE_STORAGE_PROVIDER: source.FILE_STORAGE_PROVIDER as ProviderValue,
    SEARCH_PROVIDER: source.SEARCH_PROVIDER as ProviderValue,
    PB_URL_INTERNAL: source.PB_URL_INTERNAL!, BETTER_AUTH_URL: source.BETTER_AUTH_URL!,
    MAIL_PROVIDER: source.MAIL_PROVIDER as ProviderValue,
  };
}
