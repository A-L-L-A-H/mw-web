export interface ConceptSummary {
  readonly id: string;
  readonly label: string;
  readonly summary: string;
  readonly locale: string;
  readonly relationshipCount: number;
  readonly sourceCount: number;
}

export interface PublicConcept extends ConceptSummary {
  readonly translations: Readonly<Record<string, string>>;
  readonly metadata: Readonly<Record<string, string>>;
  readonly relationships: readonly string[];
  readonly sources: readonly string[];
  readonly revisions: readonly string[];
}

export const publicConcepts: readonly PublicConcept[] = [
  {
    id: 'CONCEPT-001',
    label: 'Knowledge',
    summary: 'Structured understanding that can be examined, transmitted, and revised.',
    locale: 'en',
    relationshipCount: 2,
    sourceCount: 1,
    translations: { id: 'Pengetahuan', en: 'Knowledge', ar: 'المعرفة' },
    metadata: { domain: 'ontology', status: 'published' },
    relationships: ['related to Understanding', 'part of Living Atlas'],
    sources: ['Source 001'],
    revisions: ['Revision 001'],
  },
  {
    id: 'CONCEPT-002',
    label: 'Ontology',
    summary: 'The formal structure of concepts and their relationships.',
    locale: 'en',
    relationshipCount: 1,
    sourceCount: 2,
    translations: { id: 'Ontologi', en: 'Ontology', ar: 'أنطولوجيا' },
    metadata: { domain: 'ontology', status: 'published' },
    relationships: ['contains Knowledge'],
    sources: ['Source 002', 'Source 003'],
    revisions: ['Revision 002'],
  },
];

export function localizedConcept(concept: PublicConcept, locale: string): PublicConcept {
  return { ...concept, label: concept.translations[locale] ?? concept.label, locale };
}
