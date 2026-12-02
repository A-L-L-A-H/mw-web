import type { PersistencePort, Repository } from '@allah-com/ports';
import { createMappedRepository, createProviderRecordGateway, type ProviderRecord } from './mapped-repository';

export type PocketBaseRecord = ProviderRecord;

export interface PocketBasePersistenceAdapterOptions {
  readonly endpoint?: string;
  readonly token?: string;
  readonly provider?: string;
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

export function createPocketBasePersistenceAdapter(options: PocketBasePersistenceAdapterOptions = {}): PocketBasePersistencePort {
  const provider = options.provider ?? 'pocketbase';
  const gateway = createProviderRecordGateway({ endpoint: options.endpoint, token: options.token, provider });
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
