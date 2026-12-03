import type { EntityEnvelope, Page, PageRequest, Repository } from '@allah-com/ports';
import { ConflictError, NotFoundError, ValidationError } from '@allah-com/ports';

export type { Page, PageRequest };

export interface ProviderRecord {
  readonly id: string;
  readonly public_id: string;
  readonly locale?: string;
  readonly status?: string;
  readonly [key: string]: unknown;
}

export interface SearchGatewayFilters {
  readonly locale?: string;
  readonly status?: string;
  readonly author?: string;
  readonly publishedOnly?: boolean;
}

export interface RecordGateway {
  list(collection: string, request: PageRequest): Promise<Page<ProviderRecord>>;
  findByPublicId(collection: string, publicId: string): Promise<ProviderRecord | null>;
  findByProviderId(collection: string, providerId: string): Promise<ProviderRecord | null>;
  create(collection: string, input: Record<string, unknown>): Promise<ProviderRecord>;
  update(collection: string, providerId: string, input: Record<string, unknown>): Promise<ProviderRecord>;
  delete(collection: string, providerId: string): Promise<void>;
  health(): Promise<{ status: "ok" | "degraded"; provider: string }>;
  search(
    collection: string,
    query: string,
    filters: SearchGatewayFilters,
    cursor: string | undefined,
    perPage: number,
    fields?: string,
  ): Promise<{ items: Record<string, unknown>[]; totalItems: number; nextCursor: string | null }>;
}

function comparePublicId(a: ProviderRecord, b: ProviderRecord): number {
  const left = String(a.public_id);
  const right = String(b.public_id);
  return left < right ? -1 : left > right ? 1 : 0;
}

/**
 * Minimal evaluator for the PocketBase filter grammar this codebase actually
 * emits: `field = "value"` equality terms joined by ` && `, with ` || `
 * alternatives inside a term (e.g. `from_concept = "x" || to_concept = "x"`).
 * Anything outside that grammar throws instead of being silently ignored, so
 * tests cannot pass while the in-memory gateway over-returns rows.
 */
interface FilterCondition {
  readonly anyOf: readonly { readonly field: string; readonly value: string }[];
}

const FILTER_EQUALITY = /^\s*([A-Za-z0-9_.]+)\s*=\s*"((?:[^"\\]|\\.)*)"\s*$/;

function unescapeFilterValue(value: string): string {
  return value.replace(/\\(["\\])/g, '$1');
}

/** Escape a value for interpolation inside a PocketBase double-quoted filter literal. */
export function escapeFilterValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function parseFilter(filter: string): readonly FilterCondition[] {
  return filter.split(' && ').map((term) => ({
    anyOf: term.split(' || ').map((part) => {
      const match = FILTER_EQUALITY.exec(part);
      if (!match?.[1] || match[2] === undefined) {
        throw new ValidationError(
          `in-memory gateway cannot evaluate filter term: "${part.trim()}"`,
        );
      }
      return { field: match[1], value: unescapeFilterValue(match[2]) };
    }),
  }));
}

function matchesFilter(record: ProviderRecord, conditions: readonly FilterCondition[]): boolean {
  return conditions.every((condition) =>
    condition.anyOf.some(({ field, value }) => String(record[field] ?? '') === value),
  );
}

export function createMappedRepository<TEntity>(
  gateway: RecordGateway,
  collection: string,
  map: (record: ProviderRecord) => TEntity,
): Repository<TEntity, Record<string, unknown>> {
  const findByPublicId = async (publicId: string): Promise<TEntity | null> => {
    const record = await gateway.findByPublicId(collection, publicId);
    return record ? map(record) : null;
  };

  return {
    findById: findByPublicId,
    findByPublicId,
    findByProviderId: async (providerId: string) => {
      const record = await gateway.findByProviderId(collection, providerId);
      return record ? map(record) : null;
    },
    list: async (request: PageRequest) => {
      const page = await gateway.list(collection, request);
      return { items: page.items.map(map), nextCursor: page.nextCursor };
    },
    create: async (publicId: string, input: Record<string, unknown>): Promise<EntityEnvelope<TEntity>> => {
      if (!publicId) throw new ValidationError(`public ID required to create ${collection}`);
      const record = await gateway.create(collection, { ...input, public_id: publicId });
      return { publicId: record.public_id, providerId: record.id, entity: map(record) };
    },
    update: async (publicId: string, input: Partial<Record<string, unknown>>): Promise<EntityEnvelope<TEntity>> => {
      const existing = await gateway.findByPublicId(collection, publicId);
      if (!existing) throw new NotFoundError(collection, publicId);
      const patch: Record<string, unknown> = { ...input };
      delete patch.public_id;
      delete patch.id;
      const record = await gateway.update(collection, existing.id, patch);
      return { publicId: record.public_id, providerId: record.id, entity: map(record) };
    },
    delete: async (publicId: string): Promise<void> => {
      const existing = await gateway.findByPublicId(collection, publicId);
      if (!existing) throw new NotFoundError(collection, publicId);
      await gateway.delete(collection, existing.id);
    },
  };
}

interface GatewayOptions {
  readonly endpoint: string | undefined;
  readonly token: string | undefined;
  readonly provider: string;
}

interface StoredCollection {
  readonly records: ProviderRecord[];
}

export function createInMemoryGateway(seed: Record<string, readonly ProviderRecord[]> = {}): RecordGateway & { dump(): Record<string, readonly ProviderRecord[]> } {
  const store = new Map<string, StoredCollection>();
  for (const [collection, records] of Object.entries(seed)) {
    store.set(collection, { records: [...records] });
  }
  let nextId = 1;

  const ensure = (collection: string): StoredCollection => {
    const existing = store.get(collection);
    if (existing) return existing;
    const created = { records: [] as ProviderRecord[] };
    store.set(collection, created);
    return created;
  };

  const health = async (): Promise<{ status: "ok" | "degraded"; provider: string }> => ({
    status: "ok",
    provider: "in-memory",
  });

  return {
    list: async (collection: string, request: PageRequest): Promise<Page<ProviderRecord>> => {
      // Mirror the live gateway: ascending public_id keyset pagination for cursors,
      // same ordering for offset pagination, nextCursor only when more rows remain.
      let filtered = [...ensure(collection).records];
      if (request.locale) {
        filtered = filtered.filter((record) => record.locale === request.locale);
      }
      if (request.status) {
        filtered = filtered.filter((record) => record.status === request.status);
      }
      if (request.filter) {
        const conditions = parseFilter(request.filter);
        filtered = filtered.filter((record) => matchesFilter(record, conditions));
      }
      const sorted = filtered.sort(comparePublicId);
      const cursor = request.cursor;
      const ordered = cursor ? sorted.filter((record) => String(record.public_id) > cursor) : sorted;
      const limit = request.limit ?? 50;
      const offset = cursor ? 0 : Math.floor((request.offset ?? 0) / limit) * limit;
      const items = ordered.slice(offset, offset + limit);
      const last = items[items.length - 1];
      const nextCursor = ordered.length > offset + items.length && last ? String(last.public_id) : null;
      return { items, nextCursor };
    },
    findByPublicId: async (collection: string, publicId: string) =>
      ensure(collection).records.find((record) => record.public_id === publicId) ?? null,
    findByProviderId: async (collection: string, providerId: string) =>
      ensure(collection).records.find((record) => record.id === providerId) ?? null,
    create: async (collection: string, input: Record<string, unknown>) => {
      const publicId = String(input.public_id ?? '');
      const coll = ensure(collection);
      if (publicId && coll.records.some((record) => record.public_id === publicId)) {
        throw new ConflictError(collection, `duplicate public_id "${publicId}"`);
      }
      const record: ProviderRecord = { id: `pb-${nextId++}`, public_id: publicId, ...input };
      coll.records.push(record);
      return record;
    },
    update: async (collection: string, providerId: string, input: Record<string, unknown>) => {
      const coll = ensure(collection);
      const idx = coll.records.findIndex((r) => r.id === providerId);
      const existing = coll.records[idx];
      if (!existing) throw new NotFoundError(collection, providerId);
      const updated: ProviderRecord = { ...existing, ...input, id: providerId, public_id: existing.public_id };
      coll.records[idx] = updated;
      return updated;
    },
    delete: async (collection: string, providerId: string) => {
      const coll = ensure(collection);
      const idx = coll.records.findIndex((r) => r.id === providerId);
      if (idx === -1) throw new NotFoundError(collection, providerId);
      coll.records.splice(idx, 1);
    },
    health,
    search: async function(
      this: RecordGateway,
      collection: string,
      query: string,
      filters: SearchGatewayFilters,
      cursor: string | undefined,
      perPage: number,
      fields?: string
    ): Promise<{ items: Record<string, unknown>[]; totalItems: number; nextCursor: string | null }> {
      const request: PageRequest = {
        locale: filters.locale ?? 'en',
        limit: perPage,
        ...(filters.publishedOnly ? { status: 'published' } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(cursor ? { cursor } : {}),
        ...(filters.author ? { filter: `author_public_id = "${escapeFilterValue(filters.author)}"` } : {}),
      };
      const result = await this.list(collection, request);
      // Mirror the live gateway's `~` contains match on title and content.
      let items = result.items;
      if (query && query.trim()) {
        const q = query.trim().toLowerCase();
        items = items.filter((record: ProviderRecord) => {
          const title = String(record.title ?? '').toLowerCase();
          const content = String(record.content ?? '').toLowerCase();
          return title.includes(q) || content.includes(q);
        });
      }
      return {
        items: items as unknown as Record<string, unknown>[],
        totalItems: items.length,
        nextCursor: result.nextCursor,
      };
    },
    dump: () => Object.fromEntries([...store.entries()].map(([key, value]) => [key, value.records])),
  };
}

export function createProviderRecordGateway(options: GatewayOptions): RecordGateway {
  if (!options.endpoint || !options.token) {
    return createInMemoryGateway();
  }
  throw new Error('remote PocketBase gateway is not configured for this environment');
}
