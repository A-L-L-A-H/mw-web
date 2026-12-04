import Client from 'pocketbase';
import { ConflictError, NotFoundError, UnauthorizedError, ValidationError } from '@allah-com/ports';
import { createInMemoryGateway, escapeFilterValue } from './mapped-repository';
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
  nextCursor: string | null;
}

export interface SearchGatewayFilters {
  readonly locale?: string;
  readonly status?: string;
  readonly author?: string;
  readonly publishedOnly?: boolean;
}

/** Semantic search operation implemented by the PocketBase record gateway. */
export interface PocketBaseSearchGateway {
  search(
    collection: string,
    query: string,
    filters: SearchGatewayFilters,
    cursor: string | undefined,
    perPage: number,
    fields?: string,
  ): Promise<{ items: Record<string, unknown>[]; totalItems: number; nextCursor: string | null }>;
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
  // Workflow relations and notification fields
  'document', 'recipient_public_id', 'event', 'read_at',
  'document', 'recipient_public_id', 'event', 'message', 'read_at',
  'rollback_to_version', 'initiated_by', 'discussion', 'author', 'proposal',
  'voter', 'choice', 'voted_at', 'moderator', 'parent_post', 'ontology',
  'taxonomy', 'concept', 'value', 'source', 'target', 'voting_starts_at',
  'voting_ends_at',
  // Document revision fields
  // Fields consumed by domain mappers (taxonomy, ontology revisions, research,
  // and concept graph traversal); omitting these silently drops live data.
  'change_summary', 'evidence_count', 'from_concept', 'inverse_name',
  'is_directed', 'kind', 'locator', 'message', 'parent', 'record_public_id',
  'relation_type', 'role', 'snapshot', 'sort_order', 'to_concept',
]);

export function mapPBRecord(record: Record<string, unknown>): ProviderRecord {
  const mapped: Record<string, unknown> = {
    id: String(record.id ?? ''),
    public_id: String(record.public_id ?? ''),
  };
  for (const [key, value] of Object.entries(record)) {
    if (ALLOWED_FIELDS.has(key)) mapped[key] = value;
  }
  return mapped as ProviderRecord;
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

function pbStatus(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const record = error as Record<string, unknown>;
  if (typeof record.status === 'number' && record.status !== 0) return record.status;
  if (record.response && typeof record.response === 'object') {
    const code = (record.response as Record<string, unknown>).code;
    if (typeof code === 'number' && code !== 0) return code;
  }
  return undefined;
}

function isUniqueViolation(error: unknown): boolean {
  const detail = errorDetail(error).toLowerCase();
  return detail.includes('unique') || detail.includes('already exists');
}

/**
 * Map a PocketBase client error to a provider-neutral persistence error.
 * PocketBase reports unique-index violations as 400 with "must be unique" in
 * response.data, so conflict detection must precede the generic 400 validation case.
 */
function mapPBError(error: unknown, operation: string, entity: string, id?: string): never {
  const status = pbStatus(error);
  const detail = errorDetail(error);
  if (status === 404 || isNotFound(error)) {
    throw new NotFoundError(entity, id ?? entity);
  }
  if (status === 401) {
    throw new UnauthorizedError(`${operation} ${entity}: authentication required`);
  }
  if (status === 403) {
    throw new UnauthorizedError(`${operation} ${entity}: forbidden`);
  }
  if (isUniqueViolation(error)) {
    throw new ConflictError(entity, detail);
  }
  if (status === 400 || status === 422) {
    const response = (error as Record<string, unknown>).response;
    const data = response && typeof response === 'object' ? (response as Record<string, unknown>).data : undefined;
    throw new ValidationError(`invalid ${entity} payload: ${detail}`, data);
  }
  throw new Error(`Failed to ${operation} ${entity}: ${detail}`);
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
  if (request.status) {
    filters.push(`status = "${escapeFilterValue(request.status)}"`);
  }
  if (request.filter) {
    // Internal-only provider filter expression (advanced use only). Every
    // interpolation site must escape user-originated values with
    // escapeFilterValue; route input must never be forwarded as raw filter text.
    filters.push(`(${request.filter})`);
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

  const gateway: RecordGateway & PocketBaseSearchGateway = {
    // search implementation below
    async list(collection: string, request: PageRequest): Promise<Page<ProviderRecord>> {
      const filter = buildFilter(request);
      // Ascending public_id ordering for both offset and cursor pagination keeps
      // nextCursor continuous: a cursor handed to the caller never replays or skips rows.
      const sort = cursorField();
      const page = Math.floor((request.offset ?? 0) / (request.limit ?? 50)) + 1;
      const perPage = request.limit ?? 50;

      let result;
      try {
        const params: Record<string, unknown> = { sort };
        if (filter) params.filter = filter;
        result = await withTimeout(pb.collection(collection).getList(page, perPage, params), timeoutMs);
      } catch (error) {
        const message = errorDetail(error).toLowerCase();
        if (message.includes('collection')) {
          throw new NotFoundError(collection, collection);
        }
        mapPBError(error, 'list', collection);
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
        const message = errorDetail(error).toLowerCase();
        if (message.includes('collection')) {
          throw new NotFoundError(collection, collection);
        }
        mapPBError(error, 'find', collection, publicId);
      }
    },

    async findByProviderId(collection: string, providerId: string): Promise<ProviderRecord | null> {
      try {
        const record = await withTimeout(pb.collection(collection).getOne(providerId), timeoutMs);
        return mapPBRecord(record);
      } catch (error) {
        if (isNotFound(error)) return null;
        mapPBError(error, 'find', collection, providerId);
      }
    },

    async create(collection: string, input: Record<string, unknown>): Promise<ProviderRecord> {
      try {
        const record = await withTimeout(pb.collection(collection).create(input), timeoutMs);
        return mapPBRecord(record);
      } catch (error) {
        mapPBError(error, 'create', collection, String(input.public_id ?? ''));
      }
    },

    async update(collection: string, providerId: string, input: Record<string, unknown>): Promise<ProviderRecord> {
      try {
        const record = await withTimeout(pb.collection(collection).update(providerId, input), timeoutMs);
        return mapPBRecord(record);
      } catch (error) {
        if (isNotFound(error)) throw new NotFoundError(collection, providerId);
        mapPBError(error, 'update', collection, providerId);
      }
    },

    async delete(collection: string, providerId: string): Promise<void> {
      try {
        await withTimeout(pb.collection(collection).delete(providerId), timeoutMs);
      } catch (error) {
        if (isNotFound(error)) throw new NotFoundError(collection, providerId);
        mapPBError(error, 'delete', collection, providerId);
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

    async search(
      collection: string,
      query: string,
      filters: SearchGatewayFilters,
      cursor: string | undefined,
      perPage: number,
      fields?: string
    ): Promise<PBListResult> {
      try {
        // Build PocketBase filter using the ~ (contains) operator for text search
        // and equality filters for structured fields
        const filterParts: string[] = [];

        // Text search: use ~ operator on title and content
        if (query && query.trim()) {
          const escapedQuery = escapeFilterValue(query.trim());
          filterParts.push(`(title ~ "${escapedQuery}" || content ~ "${escapedQuery}")`);
        }

        // Structured equality filters. Values originate from query parameters,
        // so every interpolation is escaped to keep filter syntax intact.
        if (filters.locale) {
          filterParts.push(`locale = "${escapeFilterValue(filters.locale)}"`);
        }
        if (filters.status) {
          filterParts.push(`status = "${escapeFilterValue(filters.status)}"`);
        }
        if (filters.author) {
          filterParts.push(`author_public_id = "${escapeFilterValue(filters.author)}"`);
        }
        // Default to published-only unless explicitly allowed to see drafts.
        if (filters.publishedOnly && !filters.status) {
          filterParts.push(`status = "published"`);
        }

        const filter = filterParts.join(' && ');

        const params: Record<string, unknown> = {
          sort: cursorField(),
        };
        if (filter) params.filter = filter;
        if (cursor) {
          // Keyset pagination using public_id cursor
          const escapedCursor = escapeFilterValue(cursor);
          params.filter = filter ? `${filter} && public_id > "${escapedCursor}"` : `public_id > "${escapedCursor}"`;
        }
        if (fields) params.fields = fields;

        const page = 1; // With cursor-based pagination, we always fetch page 1
        const result = await withTimeout(
          pb.collection(collection).getList(page, perPage, params),
          timeoutMs
        );
        // Return nextCursor if there are more items
        const lastItem = result.items[result.items.length - 1];
        const hasMore = result.items.length === perPage;
        const nextCursor = hasMore && lastItem ? String(lastItem.public_id) : null;
        return {
          items: result.items,
          totalItems: result.totalItems,
          totalPages: result.totalPages,
          page: result.page,
          perPage: result.perPage,
          nextCursor,
        };
      } catch (error) {
        const message = errorDetail(error).toLowerCase();
        if (message.includes('collection')) {
          throw new NotFoundError(collection, collection);
        }
        mapPBError(error, 'search', collection);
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
