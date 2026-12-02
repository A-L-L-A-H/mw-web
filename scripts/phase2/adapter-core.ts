import type { EntityEnvelope, Page, PageRequest, PersistencePort, Repository } from '@allah-com/ports';

export interface ProviderRecord {
  readonly id: string;
  readonly public_id: string;
  readonly [key: string]: unknown;
}

export interface RecordGateway {
  list(collection: string, request: PageRequest): Promise<Page<ProviderRecord>>;
  findByPublicId(collection: string, publicId: string): Promise<ProviderRecord | null>;
  findByProviderId(collection: string, providerId: string): Promise<ProviderRecord | null>;
  create(collection: string, input: Record<string, unknown>): Promise<ProviderRecord>;
}

export class MappedRepository<TEntity> implements Repository<TEntity, Record<string, unknown>> {
  constructor(
    private readonly gateway: RecordGateway,
    private readonly collection: string,
    private readonly map: (record: ProviderRecord) => TEntity,
  ) {}

  async findByPublicId(publicId: string): Promise<TEntity | null> {
    const record = await this.gateway.findByPublicId(this.collection, publicId);
    return record ? this.map(record) : null;
  }

  async findByProviderId(providerId: string): Promise<TEntity | null> {
    const record = await this.gateway.findByProviderId(this.collection, providerId);
    return record ? this.map(record) : null;
  }

  async list(request: PageRequest): Promise<Page<TEntity>> {
    const page = await this.gateway.list(this.collection, request);
    return { items: page.items.map(this.map), nextCursor: page.nextCursor };
  }

  async create(publicId: string, input: Record<string, unknown>): Promise<EntityEnvelope<TEntity>> {
    if (!publicId) throw new Error('public ID required');
    const record = await this.gateway.create(this.collection, { ...input, public_id: publicId });
    return { publicId: record.public_id, providerId: record.id, entity: this.map(record) };
  }
}

export interface PocketBasePersistenceOptions {
  readonly gateway: RecordGateway;
  readonly provider?: string;
}

export function createPocketBasePersistenceAdapter(options: PocketBasePersistenceOptions): PersistencePort {
  const provider = options.provider ?? 'pocketbase';
  const repository = <T>(collection: string, map: (record: ProviderRecord) => T): Repository<T, Record<string, unknown>> =>
    new MappedRepository(options.gateway, collection, map);
  const identity = (record: ProviderRecord): ProviderRecord => record;
  return {
    capabilities: {
      transactions: 'none',
      cursorPagination: false,
      offsetPagination: true,
      optimisticConcurrency: false,
      atomicUpsert: false,
    },
    repositories: {
      concepts: repository('concepts', identity),
      ontologies: repository('ontologies', identity),
      sources: repository('sources', identity),
      research: repository('research_claims', identity),
      community: repository('member_profiles', identity),
    },
    health: async () => ({ status: 'ok', provider }),
  };
}
