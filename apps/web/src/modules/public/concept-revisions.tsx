import { localizedConcept, publicConcepts } from './model';

export function ConceptRevisions({ id, locale }: { readonly id: string; readonly locale: string }) {
  const concept = localizedConcept(publicConcepts.find((item) => item.id === id) ?? publicConcepts[0], locale);
  return <ol>{concept.revisions.map((revision) => <li key={revision}>{revision}</li>)}</ol>;
}
