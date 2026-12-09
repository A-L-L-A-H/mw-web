import { Badge, Card } from '@moonwitness/ui';
import { patterns } from '../../design-system/patterns';
import { publicConcepts } from './model';

export function EditorialCards() {
  return (
    <div className="editorial-cards">
      {publicConcepts.map((concept) => (
        <Card key={concept.id} aria-label={concept.label}>
          <h3>{concept.label}</h3>
          <p>{concept.summary}</p>
          <Badge>{patterns.ConceptCard.composedOf.join(' · ')}</Badge>
        </Card>
      ))}
    </div>
  );
}
