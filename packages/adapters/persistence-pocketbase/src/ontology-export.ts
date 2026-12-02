import type { OntologyGraph } from '../../../domain/src/ontology';

export function exportOntology(graph: OntologyGraph): string {
  return JSON.stringify({ terms: graph.terms, relations: graph.relations }, null, 2);
}
