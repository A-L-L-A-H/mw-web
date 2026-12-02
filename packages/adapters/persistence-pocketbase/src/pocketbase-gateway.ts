import Client from 'pocketbase';
import type { ProviderRecord, Page, PageRequest, RecordGateway } from './mapped-repository';

interface PocketBaseGatewayOptions {
  readonly endpoint: string;
  readonly token: string;
  readonly provider: string;
  readonly timeoutMs?: number;
}

interface PBListResult {
  items: Record<string, unknown>[];
  totalItems: number;
  totalPages: number;
  page: number;
  perPage: number;
}

function mapPBRecord(record: Record<string, unknown>): ProviderRecord {
  // PocketBase records come from SDK with id, created, updated fields
  // Preserve all fields, but ensure id and public_id are strings
  return {
    id: String(record.id ?? ''),
    public_id: String(record.public_id ?? ''),
    ...record,
  };
}

function escapeFilterValue(value: string): string {
  // PocketBase filter syntax: escape backslashes and quotes
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function errorDetail(error: unknown): string {
  if (!error || typeof error !== 'object') return String(error);
  const record = error as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof record.message === 'string') parts.push(record.message);
  if (record.response && typeof record.response === 'object') {
    const response = record.response as Record<string, unknown>;
    if (typeof response.message === 'string') parts.push(response.message);
    if (response.data && typeof response.data === 'object') {
      parts.push(JSON.stringify(response.data));
    }
  }
  return parts.length > 0 ? parts.join(': ') : String(error);
}

function isNotFound(error: unknown): boolean {
  const detail = errorDetail(error).toLowerCase();
  return detail.includes('404') || detail.includes("wasn't found") || detail.includes('not found');
}

function buildFilter(request: PageRequest): string {
  const filters: string[] = [];
  if (request.cursor) {
    filters.push(`public_id > "${escapeFilterValue(request.cursor)}"`);
  }
  return filters.join(' && ');
}

// Cursor pagination uses public_id since most collections have no autodate field.
function cursorField(): string {
  return 'public_id';
}

export async function createPocketBaseGateway(options: PocketBaseGatewayOptions): Promise<RecordGateway> {
  const { endpoint, token, provider, timeoutMs = 30000 } = options;

  const pb = new Client(endpoint);

  // Authenticate as admin using token (superuser authStore.save)
  pb.authStore.save(token, null);

  // Verify connection
  try {
    await pb.health.check();
  } catch (error) {
    throw new Error(`PocketBase health check failed: ${error instanceof Error ? error.message : String(error)}`);
  }

  const gateway: RecordGateway = {
    async list(collection: string, request: PageRequest): Promise<Page<ProviderRecord>> {
      const filter = buildFilter(request);
      const sort = request.cursor ? cursorField() : `-${cursorField()}`;
      // Cursor pagination: always page 1 with filter on created > cursor
      // Offset pagination: convert offset to page number
      const page = request.cursor ? 1 : Math.floor((request.offset ?? 0) / (request.limit ?? 50)) + 1;
      const perPage = request.limit ?? 50;

      let result: PBListResult;
      try {
        // PocketBase requires explicit filter: '' rather than omitting the key
        const params: Record<string, unknown> = { filter, sort };
        result = await pb.collection(collection).getList(page, perPage, params);
      } catch (error) {
        const message = errorDetail(error);
        if (message.includes('404') || message.toLowerCase().includes('collection')) {
          throw new Error(`Collection "${collection}" not found or inaccessible: ${message}`);
        }
        throw new Error(`Failed to list records: ${message}`);
      }

      const lastItem = result.items[result.items.length - 1];
      const hasMore = result.page < result.totalPages;
      return {
        items: result.items.map(mapPBRecord),
        nextCursor: hasMore && lastItem ? String(lastItem[cursorField()] ?? '') : null,
      };
    },

    async findByPublicId(collection: string, publicId: string): Promise<ProviderRecord | null> {
      try {
        const records = await pb.collection(collection).getFullList({
          filter: `public_id = "${escapeFilterValue(publicId)}"`,
        });
        const first = records[0];
        return first ? mapPBRecord(first as Record<string, unknown>) : null;
      } catch (error) {
        const message = errorDetail(error);
        if (message.includes('404') || message.toLowerCase().includes('collection')) {
          throw new Error(`Collection "${collection}" not found or inaccessible: ${message}`);
        }
        throw new Error(`Failed to find by public_id: ${message}`);
      }
    },

    async findByProviderId(collection: string, providerId: string): Promise<ProviderRecord | null> {
      try {
        const record = await pb.collection(collection).getOne(providerId);
        return mapPBRecord(record);
      } catch (error) {
        if (isNotFound(error)) {
          return null;
        }
        throw new Error(`Failed to find by provider ID: ${errorDetail(error)}`);
      }
    },

    async create(collection: string, input: Record<string, unknown>): Promise<ProviderRecord> {
      try {
        const record = await pb.collection(collection).create(input);
        return mapPBRecord(record);
      } catch (error) {
        throw new Error(`Failed to create record: ${errorDetail(error)}`);
      }
    },

    async health(): Promise<{ status: 'ok' | 'degraded'; provider: string }> {
      try {
        await pb.health.check();
        return { status: 'ok', provider };
      } catch {
        return { status: 'degraded', provider };
      }
    },
  };

  return gateway;
}

// Kept for backward compatibility - throws explicit error directing to async factory
export function createProviderRecordGateway(options: {
  readonly endpoint?: string;
  readonly token?: string;
  readonly provider?: string;
}): RecordGateway {
  if (!options.endpoint || !options.token) {
    // Import in-memory gateway dynamically to avoid circular dependency
    const { createInMemoryGateway } = require('./mapped-repository');
    return createInMemoryGateway();
  }

  throw new Error('Use createPocketBaseGateway (async) for remote connections.');
}
