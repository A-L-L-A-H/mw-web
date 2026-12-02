import { createMappedRepository, type ProviderRecord, type RecordGateway } from './mapped-repository';

export interface MappedSource {
  readonly publicId: string;
  readonly providerId: string;
  readonly kind: string;
  readonly status: 'unverified' | 'needs-review' | 'verified' | 'disputed';
  readonly locator: string;
}

function mapSource(record: ProviderRecord): MappedSource {
  return {
    publicId: record.public_id,
    providerId: record.id,
    kind: String(record.kind ?? ''),
    status: record.status as MappedSource['status'],
    locator: String(record.locator ?? ''),
  };
}

export function createKnowledgeRepository(gateway: RecordGateway) {
  return {
    ...createMappedRepository(gateway, 'sources', mapSource),
    listDocuments: createMappedRepository(gateway, 'knowledge_documents', (record) => ({
      publicId: record.public_id,
      providerId: record.id,
      title: String(record.title ?? ''),
    })),
  };
}
