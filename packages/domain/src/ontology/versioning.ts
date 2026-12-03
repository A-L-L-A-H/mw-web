import type { PublicId } from '../shared/public-id';
import type { Ontology, TaxonomyNode } from './entities';

/** Immutable snapshot taken when an ontology is published */
export interface OntologyRevision {
  readonly publicId: PublicId;
  readonly ontologyId: PublicId;
  readonly revision: number;
  readonly snapshot: string;
  readonly changeSummary: string;
  readonly createdAt: Date;
}

export interface CreateOntologyRevisionInput {
  readonly publicId: PublicId;
  readonly ontologyId: PublicId;
  readonly revision: number;
  readonly snapshot: string;
  readonly changeSummary: string;
}

export interface OntologyRevisionRepository {
  create(input: CreateOntologyRevisionInput): Promise<OntologyRevision>;
  findByPublicId(publicId: PublicId): Promise<OntologyRevision | null>;
  listByOntology(ontologyId: PublicId): Promise<readonly OntologyRevision[]>;
  findLatest(ontologyId: PublicId): Promise<OntologyRevision | null>;
}

/** Serializes an ontology plus its taxonomy into a publish snapshot string. */
export function createRevisionSnapshot(ontology: Ontology, nodes: readonly TaxonomyNode[], now: Date = new Date()): string {
  return JSON.stringify({
    format: 'ontology-revision/1',
    capturedAt: now.toISOString(),
    ontology: {
      publicId: ontology.publicId,
      locale: ontology.locale,
      title: ontology.title,
      description: ontology.description,
      status: ontology.status,
    },
    nodes: nodes.map((n) => ({
      publicId: n.publicId,
      name: n.name,
      description: n.description,
      status: n.status,
      parentId: n.parentId,
      sortOrder: n.sortOrder,
    })),
  });
}
