import type { OntologyGraph } from '@allah-com/domain';

export function linkConceptToOntology(graph: OntologyGraph, conceptId: string, termId: string): OntologyGraph {
  if (!graph.terms.some((term) => term.publicId === termId)) throw new Error('unknown ontology term');
  return { ...graph, terms: graph.terms.map((term) => term.publicId === termId ? { ...term, conceptPublicId: conceptId as typeof term.conceptPublicId } : term) };
}
