import type { EntityEnvelope, Page, PageRequest } from '@allah-com/ports';
import { createMappedRepository, type ProviderRecord, type RecordGateway } from './mapped-repository';

export interface ConceptInput {
  readonly slug: string;
  readonly labels: Readonly<Record<'id' | 'en' | 'ar', string>>;
  readonly status: 'draft' | 'published' | 'archived';
}

export interface MappedConcept {
  readonly publicId: string;
  readonly providerId: string;
  readonly slug: string;
  readonly labels: Readonly<Record<'id' | 'en' | 'ar', string>>;
  readonly status: 'draft' | 'published' | 'archived';
}

function mapConcept(record: ProviderRecord): MappedConcept {
  const raw = record.labels;
  const labels = typeof raw === 'string' ? JSON.parse(raw) as Record<string, string> : raw as Record<string, string> | undefined;
  return {
    publicId: record.public_id,
    providerId: record.id,
    slug: String(record.slug ?? ''),
    labels: { id: labels?.id ?? '', en: labels?.en ?? '', ar: labels?.ar ?? '' },
    status: record.status as MappedConcept['status'],
  };
}

export function createConceptRepository(gateway: RecordGateway) {
  const base = createMappedRepository(gateway, 'concepts', mapConcept);
  return {
    ...base,
    findBySlug: async (slug: string): Promise<MappedConcept | null> => {
      const page = await gateway.list('concepts', { limit: 100 });
      const record = page.items.find((item) => item.slug === slug);
      return record ? mapConcept(record) : null;
    },
    listPublished: async (request: PageRequest): Promise<Page<MappedConcept>> => {
      const page = await gateway.list('concepts', request);
      return { items: page.items.filter((item) => item.status === 'published').map(mapConcept), nextCursor: page.nextCursor };
    },
    createMapped: async (publicId: string, input: ConceptInput): Promise<EntityEnvelope<MappedConcept>> =>
      base.create(publicId, { ...input, labels: JSON.stringify(input.labels) }),
  };
}
