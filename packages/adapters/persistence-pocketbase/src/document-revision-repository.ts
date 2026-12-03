import type { EntityEnvelope, Page, PageRequest } from '@allah-com/ports';
import type { ProviderRecord, RecordGateway } from './mapped-repository';
import type { KnowledgeDocumentRevision } from '@allah-com/domain';

function mapDocumentRevision(record: ProviderRecord): KnowledgeDocumentRevision {
  // document field may be the relation's internal ID or the public_id - handle both
  const docRef = record.document;
  return {
    publicId: record.public_id as KnowledgeDocumentRevision['publicId'],
    documentPublicId: String(docRef ?? '') as KnowledgeDocumentRevision['documentPublicId'],
    version: Number(record.version ?? 0),
    previousState: (record.previous_state as KnowledgeDocumentRevision['previousState']) ?? null,
    newState: record.new_state as KnowledgeDocumentRevision['newState'],
    rationale: String(record.rationale ?? '') as KnowledgeDocumentRevision['rationale'],
    actorPublicId: String(record.actor_public_id ?? '') as KnowledgeDocumentRevision['actorPublicId'],
    createdAt: record.created_at as string,
  };
}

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

export function createDocumentRevisionRepository(gateway: RecordGateway) {
  return {
    async create(
      input: Omit<KnowledgeDocumentRevision, 'publicId' | 'version'>
    ): Promise<EntityEnvelope<KnowledgeDocumentRevision>> {
      // Resolve document's internal PocketBase ID for the relation field
      const docRecord = await gateway.findByPublicId('knowledge_documents', input.documentPublicId);
      const documentRelationId = docRecord?.id ?? input.documentPublicId;

      // Auto-increment version atomically
      const latestVersion = await this.findLatestVersion(input.documentPublicId);
      const nextVersion = latestVersion + 1;

      const record = await gateway.create('document_revisions', {
        public_id: crypto.randomUUID(),
        document: documentRelationId,
        version: nextVersion,
        previous_state: input.previousState,
        new_state: input.newState,
        rationale: input.rationale,
        actor_public_id: input.actorPublicId,
        created_at: input.createdAt,
      });
      return { publicId: record.public_id, providerId: record.id, entity: mapDocumentRevision(record) };
    },

    async findByPublicId(publicId: string): Promise<KnowledgeDocumentRevision | null> {
      const record = await gateway.findByPublicId('document_revisions', publicId);
      return record ? mapDocumentRevision(record) : null;
    },

    async findByDocument(documentPublicId: string): Promise<readonly KnowledgeDocumentRevision[]> {
      // Find the document's internal ID to query by relation
      const docRecord = await gateway.findByPublicId('knowledge_documents', documentPublicId);
      const documentRelationId = docRecord?.id ?? documentPublicId;
      const filter = `document = "${documentRelationId}"`;
      const page = await gateway.list('document_revisions', { filter, limit: 1000 });
      return page.items.map(mapDocumentRevision).sort((a, b) => b.version - a.version);
    },

    async findLatestVersion(documentPublicId: string): Promise<number> {
      const revisions = await this.findByDocument(documentPublicId);
      return revisions[0]?.version ?? 0;
    },

    async list(request: PageRequest): Promise<Page<KnowledgeDocumentRevision>> {
      const filter = buildFilter(request);
      const page = await gateway.list('document_revisions', { ...request, filter });
      return { items: page.items.map(mapDocumentRevision), nextCursor: page.nextCursor };
    },

    // Revisions are immutable - no update/delete
  };
}