import type { PublicId } from '../shared/public-id';

export type Locale = 'id' | 'en' | 'ar';
export type ConceptStatus = 'draft' | 'in_review' | 'published' | 'archived';

export interface LocalizedText {
  readonly locale: Locale;
  readonly value: string;
}

export interface Concept {
  readonly publicId: PublicId;
  readonly slug: string;
  readonly labels: Readonly<Record<Locale, string>>;
  readonly status: ConceptStatus;
  readonly summary: readonly LocalizedText[];
}

export function assertConceptInvariant(concept: Concept): void {
  if (!concept.publicId) throw new Error('concept public ID required');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(concept.slug)) throw new Error('concept slug must be canonical');
  if (!concept.labels.id?.trim() || !concept.labels.en?.trim()) throw new Error('concept requires id and en labels');
  if (concept.status === 'published' && !concept.summary.length) throw new Error('published concept requires summary');
}

export function localizedLabel(concept: Concept, locale: Locale): string {
  return concept.labels[locale] || concept.labels.id || concept.labels.en || concept.slug;
}

export function publishConcept(concept: Concept): Concept {
  assertConceptInvariant({ ...concept, status: 'published' });
  return { ...concept, status: 'published' };
}
