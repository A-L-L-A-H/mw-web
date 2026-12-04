import type { PersistencePort, Repository, SearchPort } from '@allah-com/ports';
import { createMappedRepository, type ProviderRecord, type RecordGateway, type SearchGatewayFilters } from './mapped-repository';
import { createPocketBaseGateway } from './pocketbase-gateway';
import {
  createOntologyRepository,
  createTaxonomyRepository,
  createClassificationRepository,
  createRelationTypeRepository,
  createConceptRelationshipRepository,
  createOntologyRevisionRepository,
} from './ontology-repository';
import { createDocumentRevisionRepository } from './document-revision-repository';
import { createScheduledPublishingRepository } from './scheduled-publishing-repository';
import { createDocumentNotificationRepository } from './document-notification-repository';
import { createPublicationRollbackRepository } from './publication-rollback-repository';
import { createPocketBaseSearchAdapter, type PocketBaseSearchGateway } from '@allah-com/search-pocketbase';

export type PocketBaseRecord = ProviderRecord;

export interface PocketBasePersistenceAdapterOptions {
  readonly endpoint?: string;
  readonly token?: string;
  readonly provider?: string;
  readonly timeoutMs?: number;
  /** Inject a pre-built gateway (seed data, stubs, or a shared production gateway). */
  readonly gateway?: RecordGateway;
}

export type PocketBaseRepository = Repository<ProviderRecord, Record<string, unknown>>;

export interface PocketBasePersistencePort extends PersistencePort {
  readonly repositories: {
    readonly concepts: PocketBaseRepository;
    readonly ontologies: PocketBaseRepository;
    readonly sources: PocketBaseRepository;
    readonly research: PocketBaseRepository;
    readonly community: PocketBaseRepository;
    readonly documents: PocketBaseRepository;
  };
  readonly ontology: ReturnType<typeof createOntologyRepository>;
  readonly taxonomy: ReturnType<typeof createTaxonomyRepository>;
  readonly classification: ReturnType<typeof createClassificationRepository>;
  readonly relationType: ReturnType<typeof createRelationTypeRepository>;
  readonly conceptRelationship: ReturnType<typeof createConceptRelationshipRepository>;
  readonly ontologyRevision: ReturnType<typeof createOntologyRevisionRepository>;
  readonly documentRevision: ReturnType<typeof createDocumentRevisionRepository>;
  readonly scheduledPublishing: ReturnType<typeof createScheduledPublishingRepository>;
  readonly documentNotification: ReturnType<typeof createDocumentNotificationRepository>;
  readonly publicationRollback: ReturnType<typeof createPublicationRollbackRepository>;
  readonly search: SearchPort;
}

export async function createPocketBasePersistenceAdapter(
  options: PocketBasePersistenceAdapterOptions = {},
): Promise<PocketBasePersistencePort> {
  const provider = options.provider ?? 'pocketbase';

  let gateway: RecordGateway;

  if (options.gateway) {
    gateway = options.gateway;
  } else if (!options.endpoint || !options.token) {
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

  const searchGateway: PocketBaseSearchGateway = gateway as unknown as PocketBaseSearchGateway;

  return {
    capabilities: {
      transactions: 'none',
      cursorPagination: true,
      offsetPagination: true,
      optimisticConcurrency: false,
      atomicUpsert: false,
      fullText: false,
      realtime: false,
      vector: false,
    },
    repositories: {
      concepts: repository('concepts'),
      ontologies: repository('ontologies'),
      sources: repository('sources'),
      research: repository('research_claims'),
      community: repository('member_profiles'),
      documents: repository('knowledge_documents'),
    },
    ontology: createOntologyRepository(gateway),
    taxonomy: createTaxonomyRepository(gateway),
    classification: createClassificationRepository(gateway),
    relationType: createRelationTypeRepository(gateway),
    conceptRelationship: createConceptRelationshipRepository(gateway),
    ontologyRevision: createOntologyRevisionRepository(gateway),
    documentRevision: createDocumentRevisionRepository(gateway),
    scheduledPublishing: createScheduledPublishingRepository(gateway),
    documentNotification: createDocumentNotificationRepository(gateway),
    publicationRollback: createPublicationRollbackRepository(gateway),
    search: createPocketBaseSearchAdapter(searchGateway),
    health: async () => gateway.health(),
  };
}

export { createMappedRepository } from './mapped-repository';

export * from './ontology-export';