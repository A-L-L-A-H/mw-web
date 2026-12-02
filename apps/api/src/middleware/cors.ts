export interface CorsPolicy {
  readonly allowedOrigins: readonly string[];
  readonly allowCredentials: boolean;
}

export function isAllowedOrigin(policy: CorsPolicy, origin: string | undefined): boolean {
  return Boolean(origin && policy.allowedOrigins.includes(origin));
}

export function corsHeaders(policy: CorsPolicy, origin: string | undefined): Record<string, string> {
  if (!isAllowedOrigin(policy, origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin!,
    'Access-Control-Allow-Credentials': policy.allowCredentials ? 'true' : 'false',
    Vary: 'Origin',
  };
}
