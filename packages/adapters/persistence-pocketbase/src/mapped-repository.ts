import type { EntityEnvelope, Page, PageRequest, Repository } from '@allah-com/ports';

export type { Page, PageRequest };

export interface ProviderRecord {
  readonly id: string;
  readonly public_id: string;
  readonly locale?: string;
  readonly status?: string;
  readonly [key: string]: unknown;
}

export interface RecordGateway {
  list(collection: string, request: PageRequest): Promise<Page<ProviderRecord>>;
  findByPublicId(collection: string, publicId: string): Promise<ProviderRecord | null>;
  findByProviderId(collection: string, providerId: string): Promise<ProviderRecord | null>;
  create(collection: string, input: Record<string, unknown>): Promise<ProviderRecord>;
  update(collection: string, providerId: string, input: Record<string, unknown>): Promise<ProviderRecord>;
  delete(collection: string, providerId: string): Promise<void>;
  health(): Promise<{ status: "ok" | "degraded"; provider: string }>;
}

export function createMappedRepository<TEntity>(
  gateway: RecordGateway,
  collection: string,
  map: (record: ProviderRecord) => TEntity,
): Repository<TEntity, Record<string, unknown>> {
  return {
    findByPublicId: async (publicId: string) => {
      const record = await gateway.findByPublicId(collection, publicId);
      return record ? map(record) : null;
    },
    findByProviderId: async (providerId: string) => {
      const record = await gateway.findByProviderId(collection, providerId);
      return record ? map(record) : null;
    },
    list: async (request: PageRequest) => {
      const page = await gateway.list(collection, request);
      return { items: page.items.map(map), nextCursor: page.nextCursor };
    },
    create: async (publicId: string, input: Record<string, unknown>): Promise<EntityEnvelope<TEntity>> => {
      if (!publicId) throw new Error('public ID required');
      const record = await gateway.create(collection, { ...input, public_id: publicId });
      return { publicId: record.public_id, providerId: record.id, entity: map(record) };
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
      const all = ensure(collection).records;
      let filtered = request.locale ? all.filter((record) => record.locale === request.locale) : all;
      if (request.status) {
        filtered = filtered.filter((record) => record.status === request.status);
      }
      return { items: filtered.slice(0, request.limit ?? 50), nextCursor: null };
    },
    findByPublicId: async (collection: string, publicId: string) =>
      ensure(collection).records.find((record) => record.public_id === publicId) ?? null,
    findByProviderId: async (collection: string, providerId: string) =>
      ensure(collection).records.find((record) => record.id === providerId) ?? null,
    create: async (collection: string, input: Record<string, unknown>) => {
      const record: ProviderRecord = { id: `pb-${nextId++}`, public_id: String(input.public_id ?? ''), ...input };
      ensure(collection).records.push(record);
      return record;
    },
    update: async (collection: string, providerId: string, input: Record<string, unknown>) => {
      const coll = ensure(collection);
      const idx = coll.records.findIndex((r) => r.id === providerId);
      const existing = coll.records[idx];
      if (!existing) throw new Error(`Record ${providerId} not found`);
      const updated: ProviderRecord = { ...existing, ...input, id: providerId, public_id: existing.public_id };
      coll.records[idx] = updated;
      return updated;
    },
    delete: async (collection: string, providerId: string) => {
      const coll = ensure(collection);
      const idx = coll.records.findIndex((r) => r.id === providerId);
      if (idx !== -1) coll.records.splice(idx, 1);
    },
    health,
    dump: () => Object.fromEntries([...store.entries()].map(([key, value]) => [key, value.records])),
  };
}

export function createProviderRecordGateway(options: GatewayOptions): RecordGateway {
  if (!options.endpoint || !options.token) {
    return createInMemoryGateway();
  }
  throw new Error('remote PocketBase gateway is not configured for this environment');
}