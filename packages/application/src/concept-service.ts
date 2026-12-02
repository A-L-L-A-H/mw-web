import type { PageRequest, PersistencePort } from '@allah-com/ports';
import { assertConceptInvariant, localizedLabel, type Concept, type Locale } from '@allah-com/domain';

export interface ConceptView {
  readonly publicId: string;
  readonly label: string;
  readonly slug: string;
  readonly status: ConceptStatusView;
}

type ConceptStatusView = 'draft' | 'in_review' | 'published' | 'archived';

interface ConceptEntity {
  readonly publicId: string;
  readonly slug: string;
  readonly labels: Readonly<Record<Locale, string>>;
  readonly status: ConceptStatusView;
}

import { UnsupportedOperationError } from '@allah-com/ports';

export class ConceptService {
  constructor(private readonly persistence: PersistencePort) {}

  async list(locale: Locale, request: PageRequest = {}): Promise<readonly ConceptView[]> {
    // Capability honesty: check offsetPagination before using list with offset
    if (request.offset !== undefined && !this.persistence.capabilities.offsetPagination) {
      throw new UnsupportedOperationError('offset pagination', this.persistence.capabilities.constructor.name ?? 'persistence');
    }
    const page = await this.persistence.repositories.concepts.list(request);
    return page.items.map((item) => {
      const concept = item as ConceptEntity;
      const domainConcept = concept as unknown as Concept;
      assertConceptInvariant(domainConcept);
      return {
        publicId: concept.publicId,
        label: localizedLabel(domainConcept, locale),
        slug: concept.slug,
        status: concept.status,
      };
    });
  }
}
