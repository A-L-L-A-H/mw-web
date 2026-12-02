import type { Page, PageRequest } from '@allah-com/ports';
import { createMappedRepository, type ProviderRecord, type RecordGateway } from './mapped-repository';

export interface MappedOntology {
  readonly publicId: string;
  readonly providerId: string;
  readonly title: string;
  readonly relationshipTypes: readonly string[];
}

function mapOntology(record: ProviderRecord): MappedOntology {
  return {
    publicId: record.public_id,
    providerId: record.id,
    title: String(record.title ?? ''),
    relationshipTypes: Array.isArray(record.relationship_types) ? record.relationship_types.map(String) : [],
  };
}

export function createOntologyRepository(gateway: RecordGateway) {
  const base = createMappedRepository(gateway, 'ontologies', mapOntology);
  return {
    ...base,
    listRelationships: async (ontologyPublicId: string, request: PageRequest): Promise<Page<ProviderRecord>> => {
      const ontology = await gateway.findByPublicId('ontologies', ontologyPublicId);
      if (!ontology) return { items: [], nextCursor: null };
      const page = await gateway.list('concept_relationships', request);
      return { items: page.items.filter((item) => item.ontology_public_id === ontologyPublicId), nextCursor: page.nextCursor };
    },
  };
}
