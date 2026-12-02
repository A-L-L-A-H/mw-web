import { ConceptMetadata } from './concept-metadata';
import { ConceptRelationships } from './concept-relationships';
import { ConceptSources } from './concept-sources';
import { ConceptRevisions } from './concept-revisions';
import { localizedConcept, publicConcepts } from './model';

export function ConceptDetailShell({ id, locale }: { readonly id: string; readonly locale: string }) {
  const concept = localizedConcept(publicConcepts.find((item) => item.id === id) ?? publicConcepts[0], locale);
  return (
    <article aria-label={`Concept detail: ${concept.label}`}>
      <h1>{concept.label}</h1>
      <p>{concept.summary}</p>
      <ConceptMetadata id={concept.id} locale={locale} />
      <ConceptRelationships id={concept.id} locale={locale} />
      <ConceptSources id={concept.id} locale={locale} />
      <ConceptRevisions id={concept.id} locale={locale} />
    </article>
  );
}
