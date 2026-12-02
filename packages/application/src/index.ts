import type { Concept as PortConcept, Ports } from '@allah-com/ports';
import { assertConceptInvariant, type Concept, type Locale, localizedLabel } from '@allah-com/domain';
import { UnsupportedOperationError } from '@allah-com/ports';

export * from './concept-service';
export * from './ontology-service';
export * from './knowledge-service';
export * from './research-service';
export * from './community-service';
export * from './auth-service';

export interface LocalizedConceptView {
  readonly id: string;
  readonly label: string;
  readonly status: Concept['status'];
}

export class ListPublishedConcepts {
  constructor(private readonly ports: Ports) {}

  async execute(locale: Locale): Promise<LocalizedConceptView[]> {
    // Capability honesty: check that the concepts port exists and can list
    if (!this.ports.capabilities) {
      throw new UnsupportedOperationError('capabilities inspection', 'ports');
    }
    const page = await this.ports.concepts.listPublished({ limit: 50 });
    return page.items.map((c: PortConcept) => {
      const raw = c as unknown as {
        publicId?: string;
        summary?: Concept['summary'];
      };
      const publicId = raw.publicId ?? c.id;
      const concept: Concept = {
        publicId: publicId as Concept['publicId'],
        slug: c.slug,
        labels: { id: c.labels.id ?? '', en: c.labels.en ?? '', ar: c.labels.ar ?? '' },
        status: c.status,
        summary: raw.summary ?? [],
      };
      assertConceptInvariant(concept);
      return { id: publicId, label: localizedLabel(concept, locale), status: c.status };
    });
  }
}
export * from './classification-mapper';
export * from './concept-ontology';
export * from './source-service';
export * from './review-status';
export * from './concept-revision';
export * from './document-revision';
export * from './publishing';
export * from './scheduled-publishing';
export * from './file-metadata';
export * from './publication-rollback';
export * from './research-revision';
export * from './discussion';
export * from './proposal';
export * from './voting';
export * from './moderation';
export * from './audit-log';
