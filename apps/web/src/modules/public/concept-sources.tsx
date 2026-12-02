import { localizedConcept, publicConcepts } from './model';

export function ConceptSources({ id, locale }: { readonly id: string; readonly locale: string }) {
  const concept = localizedConcept(publicConcepts.find((item) => item.id === id) ?? publicConcepts[0], locale);
  return <ul>{concept.sources.map((source) => <li key={source}>{source}</li>)}</ul>;
}
