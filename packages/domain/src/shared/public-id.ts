const ULID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type PublicId = string & { readonly __brand: 'PublicId' };

export function createPublicId(now: number = Date.now(), random: Uint8Array = crypto.getRandomValues(new Uint8Array(10))): PublicId {
  if (now < 0 || now > Number.MAX_SAFE_INTEGER) throw new Error('invalid public ID timestamp');
  if (random.length !== 10) throw new Error('public ID requires 10 random bytes');
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  let value = '';
  let time = now;
  for (let i = 0; i < 10; i += 1) {
    value = alphabet[time % 32]! + value;
    time = Math.floor(time / 32);
    if (time === 0) break;
  }
  for (const byte of random) {
    value += alphabet[byte % 32]!;
  }
  return value.padEnd(26, alphabet[0]!) as PublicId;
}

export function parsePublicId(value: string): PublicId {
  if (!ULID_PATTERN.test(value) && !UUID_PATTERN.test(value)) throw new Error('invalid public ID');
  return value as PublicId;
}

export function isPublicId(value: string): value is PublicId {
  try {
    parsePublicId(value);
    return true;
  } catch {
    return false;
  }
}

export interface ProviderIdMapping {
  readonly publicId: PublicId;
  readonly providerId: string;
  readonly provider: string;
}

export function mapProviderId(mapping: ProviderIdMapping, providerId: string): ProviderIdMapping {
  if (!providerId) throw new Error('provider ID required');
  return mapping.providerId === providerId ? mapping : { ...mapping, providerId };
}
