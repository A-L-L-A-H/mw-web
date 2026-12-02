import { localizedConcept, publicConcepts } from './model';

export function ConceptList({ locale }: { readonly locale: string }) {
  return (
    <section aria-label="Concept list">
      <h2>Concepts</h2>
      <ul>
        {publicConcepts.map((concept) => {
          const item = localizedConcept(concept, locale);
          return <li key={item.id}>{item.label} — {item.summary}</li>;
        })}
      </ul>
    </section>
  );
}
