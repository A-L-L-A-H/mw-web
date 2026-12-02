import { localizedConcept, publicConcepts } from './model';

export function ConceptMetadata({ id, locale }: { readonly id: string; readonly locale: string }) {
  const concept = localizedConcept(publicConcepts.find((item) => item.id === id) ?? publicConcepts[0], locale);
  return <dl>{Object.entries(concept.metadata).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>;
}
