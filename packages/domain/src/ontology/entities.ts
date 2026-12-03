import type { PublicId } from '../shared/public-id';

/** Relation kinds supported in the ontology graph */
export type RelationKind =
  | 'is_a'           // subclass / type-of
  | 'part_of'        // meronymy
  | 'related_to'     // generic association
  | 'contradicts'    // opposition
  | 'supports'       // evidence-for
  | 'derives_from'   // etymological / historical
  | 'see_also';      // cross-reference

/** Predefined relation types with inverse pairs */
export const RELATION_TYPES: ReadonlyArray<{
  readonly kind: RelationKind;
  readonly inverse: RelationKind;
  readonly label: string;
  readonly inverseLabel: string;
}> = [
  { kind: 'is_a', inverse: 'is_a', label: 'is a', inverseLabel: 'has subtype' },
  { kind: 'part_of', inverse: 'part_of', label: 'part of', inverseLabel: 'has part' },
  { kind: 'related_to', inverse: 'related_to', label: 'related to', inverseLabel: 'related to' },
  { kind: 'contradicts', inverse: 'contradicts', label: 'contradicts', inverseLabel: 'contradicted by' },
  { kind: 'supports', inverse: 'supports', label: 'supports', inverseLabel: 'supported by' },
  { kind: 'derives_from', inverse: 'derives_from', label: 'derives from', inverseLabel: 'derives into' },
  { kind: 'see_also', inverse: 'see_also', label: 'see also', inverseLabel: 'see also' },
] as const;

/** Ontology entity - top-level container for a domain vocabulary */
export interface Ontology {
  readonly publicId: PublicId;
  readonly locale: 'id' | 'en' | 'ar';
  readonly title: string;
  readonly description: string;
  readonly status: 'draft' | 'published' | 'archived';
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Taxonomy node - hierarchical term within an ontology */
export interface TaxonomyNode {
  readonly publicId: PublicId;
  readonly locale: 'id' | 'en' | 'ar';
  readonly name: string;
  readonly description: string;
  readonly status: 'draft' | 'published' | 'archived';
  readonly ontologyId: PublicId;
  readonly parentId: PublicId | null;
  readonly sortOrder: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Classification - links a concept to a taxonomy node */
export interface Classification {
  readonly publicId: PublicId;
  readonly locale: 'id' | 'en' | 'ar';
  readonly conceptId: PublicId;
  readonly taxonomyId: PublicId;
  readonly kind: 'primary' | 'secondary';
  readonly status: 'draft' | 'published' | 'archived';
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Relation type definition - customizable relation kinds */
export interface RelationType {
  readonly publicId: PublicId;
  readonly locale: 'id' | 'en' | 'ar';
  readonly name: string;
  readonly inverseName: string;
  readonly status: 'draft' | 'published' | 'archived';
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Concept relationship - edge in the ontology graph */
export interface ConceptRelationship {
  readonly publicId: PublicId;
  readonly locale: 'id' | 'en' | 'ar';
  readonly fromConceptId: PublicId;
  readonly toConceptId: PublicId;
  readonly relationTypeId: PublicId;
  readonly isDirected: boolean;
  readonly status: 'draft' | 'published' | 'archived';
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Graph types for visualization (Cytoscape/React Flow compatible) */
export interface GraphNode {
  readonly id: string;
  readonly label: string;
  readonly type: 'ontology' | 'taxonomy' | 'concept';
  readonly data: {
    readonly publicId: PublicId;
    readonly locale: 'id' | 'en' | 'ar';
    readonly [key: string]: unknown;
  };
}

export interface GraphEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly type: RelationKind;
  readonly label: string;
  readonly data: {
    readonly relationTypeId: PublicId;
    readonly isDirected: boolean;
    readonly [key: string]: unknown;
  };
}

export interface ConceptGraph {
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
}

/** Repository ports for ontology domain */
export interface OntologyRepository {
  create(input: CreateOntologyInput): Promise<Ontology>;
  findByPublicId(publicId: PublicId): Promise<Ontology | null>;
  list(request: ListOntologiesRequest): Promise<Page<Ontology>>;
  update(publicId: PublicId, input: Partial<CreateOntologyInput>): Promise<Ontology>;
  delete(publicId: PublicId): Promise<void>;
}

export interface TaxonomyRepository {
  create(input: CreateTaxonomyInput): Promise<TaxonomyNode>;
  findByPublicId(publicId: PublicId): Promise<TaxonomyNode | null>;
  findByOntology(ontologyId: PublicId): Promise<readonly TaxonomyNode[]>;
  findDescendants(nodeId: PublicId): Promise<readonly TaxonomyNode[]>;
  findPathToRoot(nodeId: PublicId): Promise<readonly TaxonomyNode[]>;
  list(request: ListTaxonomiesRequest): Promise<Page<TaxonomyNode>>;
  update(publicId: PublicId, input: Partial<CreateTaxonomyInput>): Promise<TaxonomyNode>;
  delete(publicId: PublicId): Promise<void>;
  moveNode(nodeId: PublicId, newParentId: PublicId | null, index: number): Promise<void>;
  reorderChildren(parentId: PublicId, orderedChildIds: readonly PublicId[]): Promise<void>;
}

export interface ClassificationRepository {
  create(input: CreateClassificationInput): Promise<Classification>;
  findByPublicId(publicId: PublicId): Promise<Classification | null>;
  findByConcept(conceptId: PublicId): Promise<readonly Classification[]>;
  findByTaxonomy(taxonomyId: PublicId): Promise<readonly Classification[]>;
  list(request: ListClassificationsRequest): Promise<Page<Classification>>;
  delete(publicId: PublicId): Promise<void>;
}

export interface RelationTypeRepository {
  create(input: CreateRelationTypeInput): Promise<RelationType>;
  findByPublicId(publicId: PublicId): Promise<RelationType | null>;
  findByKind(kind: RelationKind): Promise<RelationType | null>;
  list(request: ListRelationTypesRequest): Promise<Page<RelationType>>;
  update(publicId: PublicId, input: Partial<CreateRelationTypeInput>): Promise<RelationType>;
  delete(publicId: PublicId): Promise<void>;
}

export interface ConceptRelationshipRepository {
  create(input: CreateConceptRelationshipInput): Promise<ConceptRelationship>;
  findByPublicId(publicId: PublicId): Promise<ConceptRelationship | null>;
  findByConcept(conceptId: PublicId): Promise<readonly ConceptRelationship[]>;
  findGraph(conceptId: PublicId, depth?: number): Promise<ConceptGraph>;
  list(request: ListRelationshipsRequest): Promise<Page<ConceptRelationship>>;
  update(publicId: PublicId, input: Partial<CreateConceptRelationshipInput>): Promise<ConceptRelationship>;
  delete(publicId: PublicId): Promise<void>;
}

/** Input types for create/update */
export interface CreateOntologyInput {
  readonly publicId: PublicId;
  readonly locale: 'id' | 'en' | 'ar';
  readonly title: string;
  readonly description: string;
  readonly status: 'draft' | 'published' | 'archived';
}

export interface CreateTaxonomyInput {
  readonly publicId: PublicId;
  readonly locale: 'id' | 'en' | 'ar';
  readonly name: string;
  readonly description: string;
  readonly status: 'draft' | 'published' | 'archived';
  readonly ontologyId: PublicId;
  readonly parentId: PublicId | null;
  readonly sortOrder: number;
}

export interface CreateClassificationInput {
  readonly publicId: PublicId;
  readonly locale: 'id' | 'en' | 'ar';
  readonly conceptId: PublicId;
  readonly taxonomyId: PublicId;
  readonly kind: 'primary' | 'secondary';
  readonly status: 'draft' | 'published' | 'archived';
}

export interface CreateRelationTypeInput {
  readonly publicId: PublicId;
  readonly locale: 'id' | 'en' | 'ar';
  readonly name: string;
  readonly inverseName: string;
  readonly status: 'draft' | 'published' | 'archived';
}

export interface CreateConceptRelationshipInput {
  readonly publicId: PublicId;
  readonly locale: 'id' | 'en' | 'ar';
  readonly fromConceptId: PublicId;
  readonly toConceptId: PublicId;
  readonly relationTypeId: PublicId;
  readonly isDirected: boolean;
  readonly status: 'draft' | 'published' | 'archived';
}

/** List request types */
export interface ListOntologiesRequest {
  readonly limit?: number;
  readonly cursor?: string;
  readonly locale?: 'id' | 'en' | 'ar';
  readonly status?: 'draft' | 'published' | 'archived';
}

export interface ListTaxonomiesRequest {
  readonly limit?: number;
  readonly cursor?: string;
  readonly locale?: 'id' | 'en' | 'ar';
  readonly ontologyId?: PublicId;
  readonly status?: 'draft' | 'published' | 'archived';
}

export interface ListClassificationsRequest {
  readonly limit?: number;
  readonly cursor?: string;
  readonly locale?: 'id' | 'en' | 'ar';
  readonly conceptId?: PublicId;
  readonly taxonomyId?: PublicId;
  readonly status?: 'draft' | 'published' | 'archived';
}

export interface ListRelationTypesRequest {
  readonly limit?: number;
  readonly cursor?: string;
  readonly locale?: 'id' | 'en' | 'ar';
  readonly status?: 'draft' | 'published' | 'archived';
}

export interface ListRelationshipsRequest {
  readonly limit?: number;
  readonly cursor?: string;
  readonly locale?: 'id' | 'en' | 'ar';
  readonly fromConceptId?: PublicId;
  readonly toConceptId?: PublicId;
  readonly status?: 'draft' | 'published' | 'archived';
}

/** Page response */
export interface Page<T> {
  readonly items: readonly T[];
  readonly nextCursor: string | null;
}