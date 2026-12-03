import Client from 'pocketbase';
import { createInMemoryGateway } from './mapped-repository';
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

// Whitelist of fields exposed from PocketBase records. Unknown fields (auth tokens,
// internal metadata) are intentionally dropped.
const ALLOWED_FIELDS = new Set([
  'id', 'public_id', 'locale', 'slug', 'title', 'name', 'content', 'summary',
  'status', 'labels', 'statement', 'verification_status', 'description',
  'display_name', 'version', 'change_note', 'actor_public_id', 'created_at',
  'created', 'updated', 'published_at', 'tags', 'format', 'type', 'reference',
  'url', 'metadata', 'file', 'mime_type', 'size', 'uploaded_by', 'lead_public_id',
  'started_at', 'completed_at', 'rationale', 'previous_state', 'new_state',
  'record', 'revision', 'author_public_id', 'target_type', 'target_public_id',
  'action', 'reason', 'expires_at', 'event_type', 'payload', 'ip_address',
  'user_agent', 'scheduled_at', 'created_by', 'executed_at', 'error_message',
  'rollback_to_version', 'initiated_by', 'discussion', 'author', 'proposal',
  'voter', 'choice', 'voted_at', 'moderator', 'parent_post', 'ontology',
  'taxonomy', 'concept', 'value', 'source', 'target', 'voting_starts_at',
  'voting_ends_at',
]);

function mapPBRecord(record: Record<string, unknown>): ProviderRecord {
  const mapped: Record<string, unknown> = {
    id: String(record.id ?? ''),
    public_id: String(record.public_id ?? ''),
  };
  for (const [key, value] of Object.entries(record)) {
    if (ALLOWED_FIELDS.has(key)) mapped[key] = value;
  }
  return mapped as ProviderRecord;
}

function escapeFilterValue(value: string): string {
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
  if (error && typeof error === 'object') {
    const e = error as Record<string, unknown>;
    if (e.status === 404) return true;
    if (e.response && typeof e.response === 'object' && (e.response as Record<string, unknown>).status === 404) return true;
  }
  const detail = errorDetail(error).toLowerCase();
  return detail.includes('404') || detail.includes("wasn't found") || detail.includes('not found');
}

function buildFilter(request: PageRequest): string {
  const filters: string[] = [];
  if (request.cursor) {
    // Keyset pagination on public_id (text field present in all custom collections).
    filters.push(`public_id > "${escapeFilterValue(request.cursor)}"`);
  }
  if (request.locale) {
    filters.push(`locale = "${escapeFilterValue(request.locale)}"`);
  }
  return filters.join(' && ');
}

function cursorField(): string {
  // Use public_id which exists in all custom collections
  return 'public_id';
}

// Apply timeout to a Promise using AbortSignal.timeout when available.
async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  if (typeof AbortSignal.timeout !== 'function') return promise;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      const signal = AbortSignal.timeout(timeoutMs);
      signal.addEventListener('abort', () => reject(new Error(`PocketBase request timed out after ${timeoutMs}ms`)), { once: true });
    }),
  ]);
}

export async function createPocketBaseGateway(options: PocketBaseGatewayOptions): Promise<RecordGateway> {
  const { endpoint, token, provider, timeoutMs = 30000 } = options;

  const pb = new Client(endpoint);
  pb.authStore.save(token, null);

  try {
    await withTimeout(pb.health.check(), timeoutMs);
  } catch (error) {
    throw new Error(`PocketBase health check failed: ${error instanceof Error ? error.message : String(error)}`);
  }

  const gateway: RecordGateway = {
    async list(collection: string, request: PageRequest): Promise<Page<ProviderRecord>> {
      const filter = buildFilter(request);
      // Sort by public_id (text). Ascending for cursor pagination, descending for offset.
      const sort = request.cursor ? cursorField() : `-${cursorField()}`;
      const page = request.cursor ? 1 : Math.floor((request.offset ?? 0) / (request.limit ?? 50)) + 1;
      const perPage = request.limit ?? 50;

      let result: PBListResult;
      try {
        const params: Record<string, unknown> = { sort };
        if (filter) params.filter = filter;
        result = await withTimeout(pb.collection(collection).getList(page, perPage, params), timeoutMs);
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
        const escaped = escapeFilterValue(publicId);
        const records = await withTimeout(pb.collection(collection).getFullList({ filter: `public_id = "${escaped}"` }), timeoutMs);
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
        const record = await withTimeout(pb.collection(collection).getOne(providerId), timeoutMs);
        return mapPBRecord(record);
      } catch (error) {
        if (isNotFound(error)) return null;
        throw new Error(`Failed to find by provider ID: ${errorDetail(error)}`);
      }
    },

    async create(collection: string, input: Record<string, unknown>): Promise<ProviderRecord> {
      try {
        const record = await withTimeout(pb.collection(collection).create(input), timeoutMs);
        return mapPBRecord(record);
      } catch (error) {
        throw new Error(`Failed to create record: ${errorDetail(error)}`);
      }
    },

    async update(collection: string, providerId: string, input: Record<string, unknown>): Promise<ProviderRecord> {
      try {
        const record = await withTimeout(pb.collection(collection).update(providerId, input), timeoutMs);
        return mapPBRecord(record);
      } catch (error) {
        throw new Error(`Failed to update record: ${errorDetail(error)}`);
      }
    },

    async delete(collection: string, providerId: string): Promise<void> {
      try {
        await withTimeout(pb.collection(collection).delete(providerId), timeoutMs);
      } catch (error) {
        throw new Error(`Failed to delete record: ${errorDetail(error)}`);
      }
    },

    async health(): Promise<{ status: 'ok' | 'degraded'; provider: string }> {
      try {
        await withTimeout(pb.health.check(), timeoutMs);
        return { status: 'ok', provider };
      } catch {
        return { status: 'degraded', provider };
      }
    },
  };

  return gateway;
}

// Kept for backward compatibility.
export function createProviderRecordGateway(options: {
  readonly endpoint?: string;
  readonly token?: string;
  readonly provider?: string;
}): RecordGateway {
  if (!options.endpoint || !options.token) {
    return createInMemoryGateway();
  }
  throw new Error('Use createPocketBaseGateway (async) for remote connections.');
}
