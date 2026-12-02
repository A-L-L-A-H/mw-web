import { patterns } from '../../design-system/patterns';
import { publicConcepts } from './model';

export function EditorialCards() {
  return (
    <div className="editorial-cards">
      {publicConcepts.map((concept) => (
        <section key={concept.id} aria-label={concept.label}>
          <h3>{concept.label}</h3>
          <p>{concept.summary}</p>
          <small>{patterns.ConceptCard.composedOf.join(' · ')}</small>
        </section>
      ))}
    </div>
  );
}
