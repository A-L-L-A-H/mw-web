import type { PageRequest, Page, EntityEnvelope } from '@allah-com/ports';
import type { ProviderRecord, RecordGateway } from './mapped-repository';
import type {
  Ontology,
  TaxonomyNode,
  Classification,
  RelationType,
  ConceptRelationship,
  ConceptGraph,
  GraphNode,
  GraphEdge,
  CreateOntologyInput,
  CreateTaxonomyInput,
  CreateClassificationInput,
  CreateRelationTypeInput,
  CreateConceptRelationshipInput,
  ListOntologiesRequest,
  ListTaxonomiesRequest,
  ListClassificationsRequest,
  ListRelationTypesRequest,
  ListRelationshipsRequest,
  RelationKind,
  OntologyRevision,
  CreateOntologyRevisionInput,
} from '@allah-com/domain';

/**
 * Maps a PocketBase record to an Ontology entity
 */
function mapOntology(record: ProviderRecord): Ontology {
  return {
    publicId: record.public_id as Ontology['publicId'],
    locale: record.locale as Ontology['locale'],
    title: String(record.title ?? ''),
    description: String(record.description ?? ''),
    status: record.status as Ontology['status'],
    createdAt: new Date(record.created as string | number),
    updatedAt: new Date(record.updated as string | number),
  };
}

/**
 * Maps a PocketBase record to a TaxonomyNode entity
 */
function mapTaxonomy(record: ProviderRecord): TaxonomyNode {
  return {
    publicId: record.public_id as TaxonomyNode['publicId'],
    locale: record.locale as TaxonomyNode['locale'],
    name: String(record.name ?? ''),
    description: String(record.description ?? ''),
    status: record.status as TaxonomyNode['status'],
    ontologyId: String(record.ontology ?? '') as TaxonomyNode['ontologyId'],
    parentId: record.parent ? String(record.parent) as TaxonomyNode['parentId'] : null,
    sortOrder: Number(record.sort_order ?? 0),
    createdAt: new Date(record.created as string | number),
    updatedAt: new Date(record.updated as string | number),
  };
}

/**
 * Maps a PocketBase record to a Classification entity
 */
function mapClassification(record: ProviderRecord): Classification {
  return {
    publicId: record.public_id as Classification['publicId'],
    locale: record.locale as Classification['locale'],
    conceptId: String(record.concept ?? '') as Classification['conceptId'],
    taxonomyId: String(record.taxonomy ?? '') as Classification['taxonomyId'],
    kind: record.kind as Classification['kind'],
    status: record.status as Classification['status'],
    createdAt: new Date(record.created as string | number),
    updatedAt: new Date(record.updated as string | number),
  };
}

/**
 * Maps a PocketBase record to a RelationType entity
 */
function mapRelationType(record: ProviderRecord): RelationType {
  return {
    publicId: record.public_id as RelationType['publicId'],
    locale: record.locale as RelationType['locale'],
    name: String(record.name ?? ''),
    inverseName: String(record.inverse_name ?? ''),
    status: record.status as RelationType['status'],
    createdAt: new Date(record.created as string | number),
    updatedAt: new Date(record.updated as string | number),
  };
}

/**
 * Maps a PocketBase record to a ConceptRelationship entity
 */
function mapRelationship(record: ProviderRecord): ConceptRelationship {
  return {
    publicId: record.public_id as ConceptRelationship['publicId'],
    locale: record.locale as ConceptRelationship['locale'],
    fromConceptId: String(record.from_concept ?? '') as ConceptRelationship['fromConceptId'],
    toConceptId: String(record.to_concept ?? '') as ConceptRelationship['toConceptId'],
    relationTypeId: String(record.relation_type ?? '') as ConceptRelationship['relationTypeId'],
    isDirected: Boolean(record.is_directed),
    status: record.status as ConceptRelationship['status'],
    createdAt: new Date(record.created as string | number),
    updatedAt: new Date(record.updated as string | number),
  };
}

/**
 * Builds filter string for PocketBase queries
 */
function buildFilter(request: PageRequest, extraFilters: string[] = []): string {
  const filters: string[] = [...extraFilters];
  if (request.locale) {
    filters.push(`locale = "${request.locale}"`);
  }
  if (request.status) {
    filters.push(`status = "${request.status}"`);
  }
  return filters.join(' && ');
}

/**
 * Creates the Ontology repository with PocketBase persistence
 */
export function createOntologyRepository(gateway: RecordGateway) {

  return {
    async create(input: CreateOntologyInput): Promise<EntityEnvelope<Ontology>> {
      const record = await gateway.create('ontologies', {
        public_id: input.publicId,
        locale: input.locale,
        title: input.title,
        description: input.description,
        status: input.status,
      });
      return { publicId: record.public_id, providerId: record.id, entity: mapOntology(record) };
    },

    async findByPublicId(publicId: string): Promise<Ontology | null> {
      const record = await gateway.findByPublicId('ontologies', publicId);
      return record ? mapOntology(record) : null;
    },

    async list(request: ListOntologiesRequest): Promise<Page<Ontology>> {
      const filter = buildFilter(request);
      const page = await gateway.list('ontologies', { ...request, filter });
      return { items: page.items.map(mapOntology), nextCursor: page.nextCursor };
    },

    async update(publicId: string, input: Partial<CreateOntologyInput>): Promise<Ontology> {
      const existing = await gateway.findByPublicId('ontologies', publicId);
      if (!existing) throw new Error(`Ontology ${publicId} not found`);
      const record = await gateway.update('ontologies', existing.id, {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.status !== undefined && { status: input.status }),
      });
      return mapOntology(record);
    },

    async delete(publicId: string): Promise<void> {
      const existing = await gateway.findByPublicId('ontologies', publicId);
      if (existing) {
        await gateway.delete('ontologies', existing.id);
      }
    },
  };
}

/**
 * Creates the Taxonomy repository with PocketBase persistence
 */
export function createTaxonomyRepository(gateway: RecordGateway) {

  return {
    async create(input: CreateTaxonomyInput): Promise<EntityEnvelope<TaxonomyNode>> {
      const record = await gateway.create('taxonomies', {
        public_id: input.publicId,
        locale: input.locale,
        name: input.name,
        description: input.description,
        status: input.status,
        ontology: input.ontologyId,
        parent: input.parentId,
        sort_order: input.sortOrder,
      });
      return { publicId: record.public_id, providerId: record.id, entity: mapTaxonomy(record) };
    },

    async findByPublicId(publicId: string): Promise<TaxonomyNode | null> {
      const record = await gateway.findByPublicId('taxonomies', publicId);
      return record ? mapTaxonomy(record) : null;
    },

    async findByOntology(ontologyId: string): Promise<readonly TaxonomyNode[]> {
      const filter = `ontology = "${ontologyId}"`;
      const page = await gateway.list('taxonomies', { filter, limit: 1000 });
      return page.items.map(mapTaxonomy);
    },

    async findDescendants(nodeId: string): Promise<readonly TaxonomyNode[]> {
      const filter = `parent = "${nodeId}"`;
      const page = await gateway.list('taxonomies', { filter, limit: 1000 });
      return page.items.map(mapTaxonomy);
    },

    async findPathToRoot(nodeId: string): Promise<readonly TaxonomyNode[]> {
      const path: TaxonomyNode[] = [];
      let currentId: string | null = nodeId;
      while (currentId) {
        const record = await gateway.findByPublicId('taxonomies', currentId);
        if (!record) break;
        path.push(mapTaxonomy(record));
        currentId = record.parent ? String(record.parent) : null;
      }
      return path;
    },

    async list(request: ListTaxonomiesRequest): Promise<Page<TaxonomyNode>> {
      const extraFilters: string[] = [];
      if (request.ontologyId) extraFilters.push(`ontology = "${request.ontologyId}"`);
      const filter = buildFilter(request, extraFilters);
      const page = await gateway.list('taxonomies', { ...request, filter });
      return { items: page.items.map(mapTaxonomy), nextCursor: page.nextCursor };
    },

    async update(publicId: string, input: Partial<CreateTaxonomyInput>): Promise<TaxonomyNode> {
      const existing = await gateway.findByPublicId('taxonomies', publicId);
      if (!existing) throw new Error(`Taxonomy ${publicId} not found`);
      const record = await gateway.update('taxonomies', existing.id, {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.status !== undefined && { status: input.status }),
        ...(input.parentId !== undefined && { parent: input.parentId }),
        ...(input.sortOrder !== undefined && { sort_order: input.sortOrder }),
      });
      return mapTaxonomy(record);
    },

    async delete(publicId: string): Promise<void> {
      const existing = await gateway.findByPublicId('taxonomies', publicId);
      if (existing) {
        await gateway.delete('taxonomies', existing.id);
      }
    },

    async moveNode(nodeId: string, newParentId: string | null, index: number): Promise<void> {
      const existing = await gateway.findByPublicId('taxonomies', nodeId);
      if (!existing) throw new Error(`Taxonomy ${nodeId} not found`);

      // Check for cycles: ensure newParentId is not a descendant of nodeId
      if (newParentId) {
        const descendants = await this.findDescendants(nodeId);
        const isDescendant = descendants.some((d) => d.publicId === newParentId);
        if (isDescendant) throw new Error('Cannot move node: would create cycle');
      }

      await gateway.update('taxonomies', existing.id, {
        parent: newParentId,
        sort_order: index,
      });
    },

    async reorderChildren(parentId: string, orderedChildIds: readonly string[]): Promise<void> {
      for (let i = 0; i < orderedChildIds.length; i++) {
        const childId = orderedChildIds[i];
        if (!childId) continue;
        const child = await gateway.findByPublicId('taxonomies', childId);
        if (child) {
          await gateway.update('taxonomies', child.id, { sort_order: i });
        }
      }
    },
  };
}

/**
 * Creates the Classification repository with PocketBase persistence
 */
export function createClassificationRepository(gateway: RecordGateway) {

  return {
    async create(input: CreateClassificationInput): Promise<EntityEnvelope<Classification>> {
      const record = await gateway.create('classifications', {
        public_id: input.publicId,
        locale: input.locale,
        concept: input.conceptId,
        taxonomy: input.taxonomyId,
        kind: input.kind,
        status: input.status,
      });
      return { publicId: record.public_id, providerId: record.id, entity: mapClassification(record) };
    },

    async findByPublicId(publicId: string): Promise<Classification | null> {
      const record = await gateway.findByPublicId('classifications', publicId);
      return record ? mapClassification(record) : null;
    },

    async findByConcept(conceptId: string): Promise<readonly Classification[]> {
      const filter = `concept = "${conceptId}"`;
      const page = await gateway.list('classifications', { filter, limit: 1000 });
      return page.items.map(mapClassification);
    },

    async findByTaxonomy(taxonomyId: string): Promise<readonly Classification[]> {
      const filter = `taxonomy = "${taxonomyId}"`;
      const page = await gateway.list('classifications', { filter, limit: 1000 });
      return page.items.map(mapClassification);
    },

    async list(request: ListClassificationsRequest): Promise<Page<Classification>> {
      const extraFilters: string[] = [];
      if (request.conceptId) extraFilters.push(`concept = "${request.conceptId}"`);
      if (request.taxonomyId) extraFilters.push(`taxonomy = "${request.taxonomyId}"`);
      const filter = buildFilter(request, extraFilters);
      const page = await gateway.list('classifications', { ...request, filter });
      return { items: page.items.map(mapClassification), nextCursor: page.nextCursor };
    },

    async delete(publicId: string): Promise<void> {
      const existing = await gateway.findByPublicId('classifications', publicId);
      if (existing) {
        await gateway.delete('classifications', existing.id);
      }
    },
  };
}

/**
 * Creates the RelationType repository with PocketBase persistence
 */
export function createRelationTypeRepository(gateway: RecordGateway) {

  return {
    async create(input: CreateRelationTypeInput): Promise<EntityEnvelope<RelationType>> {
      const record = await gateway.create('relationship_types', {
        public_id: input.publicId,
        locale: input.locale,
        name: input.name,
        inverse_name: input.inverseName,
        status: input.status,
      });
      return { publicId: record.public_id, providerId: record.id, entity: mapRelationType(record) };
    },

    async findByPublicId(publicId: string): Promise<RelationType | null> {
      const record = await gateway.findByPublicId('relationship_types', publicId);
      return record ? mapRelationType(record) : null;
    },

    async findByKind(kind: RelationKind): Promise<RelationType | null> {
      // We need to find by name since kind is derived from name
      const page = await gateway.list('relationship_types', { limit: 100 });
      const record = page.items.find((r) => r.name === kind);
      return record ? mapRelationType(record) : null;
    },

    async list(request: ListRelationTypesRequest): Promise<Page<RelationType>> {
      const filter = buildFilter(request);
      const page = await gateway.list('relationship_types', { ...request, filter });
      return { items: page.items.map(mapRelationType), nextCursor: page.nextCursor };
    },

    async update(publicId: string, input: Partial<CreateRelationTypeInput>): Promise<RelationType> {
      const existing = await gateway.findByPublicId('relationship_types', publicId);
      if (!existing) throw new Error(`RelationType ${publicId} not found`);
      const record = await gateway.update('relationship_types', existing.id, {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.inverseName !== undefined && { inverse_name: input.inverseName }),
        ...(input.status !== undefined && { status: input.status }),
      });
      return mapRelationType(record);
    },

    async delete(publicId: string): Promise<void> {
      const existing = await gateway.findByPublicId('relationship_types', publicId);
      if (existing) {
        await gateway.delete('relationship_types', existing.id);
      }
    },
  };
}

/**
 * Creates the ConceptRelationship repository with PocketBase persistence
 */
export function createConceptRelationshipRepository(gateway: RecordGateway) {

  return {
    async create(input: CreateConceptRelationshipInput): Promise<EntityEnvelope<ConceptRelationship>> {
      const record = await gateway.create('concept_relationships', {
        public_id: input.publicId,
        locale: input.locale,
        from_concept: input.fromConceptId,
        to_concept: input.toConceptId,
        relation_type: input.relationTypeId,
        is_directed: input.isDirected,
        status: input.status,
      });
      return { publicId: record.public_id, providerId: record.id, entity: mapRelationship(record) };
    },

    async findByPublicId(publicId: string): Promise<ConceptRelationship | null> {
      const record = await gateway.findByPublicId('concept_relationships', publicId);
      return record ? mapRelationship(record) : null;
    },

    async findByConcept(conceptId: string): Promise<readonly ConceptRelationship[]> {
      const filter = `from_concept = "${conceptId}" || to_concept = "${conceptId}"`;
      const page = await gateway.list('concept_relationships', { filter, limit: 1000 });
      return page.items.map(mapRelationship);
    },

    async findGraph(conceptId: string, depth = 2): Promise<ConceptGraph> {
      const visited = new Set<string>();
      const seenEdges = new Set<string>();
      const nodes: GraphNode[] = [];
      const edges: GraphEdge[] = [];
      const queue: Array<{ id: string; depth: number }> = [{ id: conceptId, depth: 0 }];

      while (queue.length > 0) {
        const { id, depth: currentDepth } = queue.shift()!;
        if (visited.has(id) || currentDepth > depth) continue;
        visited.add(id);

        const conceptRecord = await gateway.findByPublicId('concepts', id);
        if (conceptRecord) {
          const labels = conceptRecord.labels as Record<string, string> | undefined;
          nodes.push({
            id: `concept-${id}`,
            label: String(labels?.en ?? conceptRecord.public_id ?? id),
            type: 'concept',
            data: {
              publicId: id as GraphNode['data']['publicId'],
              locale: (conceptRecord.locale as GraphNode['data']['locale'] | undefined) ?? 'en',
            },
          });
        }

        const filter = `from_concept = "${id}" || to_concept = "${id}"`;
        const relPage = await gateway.list('concept_relationships', { filter, limit: 500 });
        for (const rel of relPage.items) {
          const relationship = mapRelationship(rel);

          if (!seenEdges.has(relationship.publicId)) {
            seenEdges.add(relationship.publicId);
            const relTypeRecord = await gateway.findByPublicId('relationship_types', relationship.relationTypeId);
            const relType = relTypeRecord ? mapRelationType(relTypeRecord) : null;
            edges.push({
              id: relationship.publicId,
              source: `concept-${relationship.fromConceptId}`,
              target: `concept-${relationship.toConceptId}`,
              type: relType?.name as RelationKind ?? 'related_to',
              label: relType?.name ?? 'related',
              data: { relationTypeId: relationship.relationTypeId, isDirected: relationship.isDirected },
            });
          }

          if (!visited.has(relationship.fromConceptId)) {
            queue.push({ id: relationship.fromConceptId, depth: currentDepth + 1 });
          }
          if (!visited.has(relationship.toConceptId)) {
            queue.push({ id: relationship.toConceptId, depth: currentDepth + 1 });
          }
        }
      }

      return { nodes, edges };
    },

    async list(request: ListRelationshipsRequest): Promise<Page<ConceptRelationship>> {
      const extraFilters: string[] = [];
      if (request.fromConceptId) extraFilters.push(`from_concept = "${request.fromConceptId}"`);
      if (request.toConceptId) extraFilters.push(`to_concept = "${request.toConceptId}"`);
      const filter = buildFilter(request, extraFilters);
      const page = await gateway.list('concept_relationships', { ...request, filter });
      return { items: page.items.map(mapRelationship), nextCursor: page.nextCursor };
    },

    async update(publicId: string, input: Partial<CreateConceptRelationshipInput>): Promise<ConceptRelationship> {
      const existing = await gateway.findByPublicId('concept_relationships', publicId);
      if (!existing) throw new Error(`ConceptRelationship ${publicId} not found`);
      const record = await gateway.update('concept_relationships', existing.id, {
        ...(input.isDirected !== undefined && { is_directed: input.isDirected }),
        ...(input.status !== undefined && { status: input.status }),
      });
      return mapRelationship(record);
    },

    async delete(publicId: string): Promise<void> {
      const existing = await gateway.findByPublicId('concept_relationships', publicId);
      if (existing) {
        await gateway.delete('concept_relationships', existing.id);
      }
    },
  };
}
/**
 * Maps a PocketBase record to an OntologyRevision entity
 */
function mapOntologyRevision(record: ProviderRecord): OntologyRevision {
  return {
    publicId: record.public_id as OntologyRevision['publicId'],
    ontologyId: String(record.ontology ?? '') as OntologyRevision['ontologyId'],
    revision: Number(record.revision ?? 0),
    snapshot: String(record.snapshot ?? ''),
    changeSummary: String(record.change_summary ?? ''),
    createdAt: new Date(record.created as string | number),
  };
}

/**
 * Creates the OntologyRevision repository with PocketBase persistence.
 * Revisions are immutable snapshots; there is intentionally no update/delete.
 */
export function createOntologyRevisionRepository(gateway: RecordGateway) {
  return {
    async create(input: CreateOntologyRevisionInput): Promise<OntologyRevision> {
      const record = await gateway.create('ontology_revisions', {
        public_id: input.publicId,
        ontology: input.ontologyId,
        revision: input.revision,
        snapshot: input.snapshot,
        change_summary: input.changeSummary,
      });
      return mapOntologyRevision(record);
    },

    async findByPublicId(publicId: string): Promise<OntologyRevision | null> {
      const record = await gateway.findByPublicId('ontology_revisions', publicId);
      return record ? mapOntologyRevision(record) : null;
    },

    async listByOntology(ontologyId: string): Promise<readonly OntologyRevision[]> {
      const filter = `ontology = "${ontologyId}"`;
      const page = await gateway.list('ontology_revisions', { filter, limit: 1000 });
      return page.items.map(mapOntologyRevision).sort((a, b) => b.revision - a.revision);
    },

    async findLatest(ontologyId: string): Promise<OntologyRevision | null> {
      const revisions = await this.listByOntology(ontologyId);
      return revisions[0] ?? null;
    },
  };
}
