import { localizedConcept, publicConcepts } from './model';

export function ConceptRelationships({ id, locale }: { readonly id: string; readonly locale: string }) {
  const concept = localizedConcept(publicConcepts.find((item) => item.id === id) ?? publicConcepts[0], locale);
  return <ul>{concept.relationships.map((relationship) => <li key={relationship}>{relationship}</li>)}</ul>;
}
