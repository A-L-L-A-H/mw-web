import type { PersistencePort, Repository } from '@allah-com/ports';
import { createMappedRepository, type ProviderRecord, type RecordGateway } from './mapped-repository';
import { createPocketBaseGateway } from './pocketbase-gateway';

export type PocketBaseRecord = ProviderRecord;

export interface PocketBasePersistenceAdapterOptions {
  readonly endpoint?: string;
  readonly token?: string;
  readonly provider?: string;
  readonly timeoutMs?: number;
}

export type PocketBaseRepository = Repository<ProviderRecord, Record<string, unknown>>;

export interface PocketBasePersistencePort extends PersistencePort {
  readonly repositories: {
    readonly concepts: PocketBaseRepository;
    readonly ontologies: PocketBaseRepository;
    readonly sources: PocketBaseRepository;
    readonly research: PocketBaseRepository;
    readonly community: PocketBaseRepository;
  };
}

export async function createPocketBasePersistenceAdapter(
  options: PocketBasePersistenceAdapterOptions = {},
): Promise<PocketBasePersistencePort> {
  const provider = options.provider ?? 'pocketbase';

  let gateway: RecordGateway;

  if (!options.endpoint || !options.token) {
    // Development/test mode: use in-memory gateway
    const { createInMemoryGateway } = await import('./mapped-repository');
    gateway = createInMemoryGateway();
  } else {
    // Production mode: use real PocketBase gateway
    gateway = await createPocketBaseGateway({
      endpoint: options.endpoint,
      token: options.token,
      provider,
      ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
    });
  }

  const repository = (collection: string): PocketBaseRepository => createMappedRepository(gateway, collection, (record) => record);

  return {
    capabilities: {
      transactions: 'none',
      cursorPagination: false,
      offsetPagination: true,
      optimisticConcurrency: false,
      atomicUpsert: false,
    },
    repositories: {
      concepts: repository('concepts'),
      ontologies: repository('ontologies'),
      sources: repository('sources'),
      research: repository('research_claims'),
      community: repository('member_profiles'),
    },
    health: async () => gateway.health(),
  };
}

export { createMappedRepository } from './mapped-repository';

export * from './ontology-export';