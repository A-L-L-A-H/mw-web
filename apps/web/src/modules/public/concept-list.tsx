import { translate, type SupportedLocale } from '@allah-com/i18n';
import { localizedConcept, publicConcepts } from './model';

export function ConceptList({ locale }: { readonly locale: SupportedLocale }) {
  return (
    <section aria-label="Concept list">
      <h2>{translate(locale, 'concepts.title')}</h2>
      <ul>
        {publicConcepts.map((concept) => {
          const item = localizedConcept(concept, locale);
          return <li key={item.id}>{item.label} — {item.summary}</li>;
        })}
      </ul>
    </section>
  );
}
