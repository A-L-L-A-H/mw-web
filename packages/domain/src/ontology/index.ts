import type { PublicId } from '../shared/public-id';

export type TermRelationKind = 'broader' | 'narrower' | 'related' | 'see-also';

export interface OntologyTerm {
  readonly publicId: PublicId;
  readonly conceptPublicId: PublicId;
  readonly taxonomyPublicId: PublicId;
  readonly label: string;
  readonly definition: string;
}

export interface OntologyRelation {
  readonly fromPublicId: PublicId;
  readonly toPublicId: PublicId;
  readonly kind: TermRelationKind;
}

export interface OntologyGraph {
  readonly terms: readonly OntologyTerm[];
  readonly relations: readonly OntologyRelation[];
}

export function assertOntologyInvariant(graph: OntologyGraph): void {
  const known = new Set(graph.terms.map((t) => t.publicId));
  if (known.size !== graph.terms.length) throw new Error('duplicate ontology term');
  for (const relation of graph.relations) {
    if (!known.has(relation.fromPublicId) || !known.has(relation.toPublicId)) {
      throw new Error('ontology relation references unknown term');
    }
    if (relation.fromPublicId === relation.toPublicId) throw new Error('ontology relation cannot be self-referential');
  }
}

export function findCycle(graph: OntologyGraph): readonly PublicId[] | null {
  const adjacency = new Map<PublicId, PublicId[]>();
  for (const relation of graph.relations) {
    if (relation.kind !== 'broader') continue;
    const list = adjacency.get(relation.fromPublicId) ?? [];
    list.push(relation.toPublicId);
    adjacency.set(relation.fromPublicId, list);
  }
  const visiting = new Set<PublicId>();
  const visited = new Set<PublicId>();
  const walk = (node: PublicId, path: PublicId[]): PublicId[] | null => {
    if (visiting.has(node)) return [...path.slice(path.indexOf(node)), node];
    if (visited.has(node)) return null;
    visiting.add(node);
    for (const next of adjacency.get(node) ?? []) {
      const cycle = walk(next, [...path, node]);
      if (cycle) return cycle;
    }
    visiting.delete(node);
    visited.add(node);
    return null;
  };
  for (const term of graph.terms) {
    const cycle = walk(term.publicId, []);
    if (cycle) return cycle;
  }
  return null;
}

// Re-export new ontology entities
export * from './entities';
