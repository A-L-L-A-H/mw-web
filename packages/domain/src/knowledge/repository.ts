import type { Repository, PageRequest, Page } from '@allah-com/ports';
import type {
  KnowledgeDocument,
  KnowledgeDocumentRevision,
  ScheduledPublishing,
  PublicationRollback,
  KnowledgeSource,
  SourceClaim,
} from './index';
import type { PublicId } from '../shared/public-id';

export type KnowledgeDocumentCreate = Omit<KnowledgeDocument, 'publicId' | 'createdAt' | 'updatedAt'>;
export type KnowledgeDocumentRevisionCreate = Omit<KnowledgeDocumentRevision, 'publicId' | 'createdAt' | 'version'>;
export type ScheduledPublishingCreate = Omit<ScheduledPublishing, 'publicId' | 'executedAt' | 'errorMessage'>;
export type PublicationRollbackCreate = Omit<PublicationRollback, 'publicId' | 'executedAt'>;

export interface KnowledgeDocumentRepository extends Repository<KnowledgeDocument, KnowledgeDocumentCreate> {
  findBySlug(slug: string, locale: string): Promise<KnowledgeDocument | null>;
  findByAuthor(authorPublicId: PublicId, request?: PageRequest): Promise<Page<KnowledgeDocument>>;
}

export interface KnowledgeDocumentRevisionRepository
  extends Repository<KnowledgeDocumentRevision, KnowledgeDocumentRevisionCreate> {
  findByDocument(documentPublicId: PublicId, request?: PageRequest): Promise<Page<KnowledgeDocumentRevision>>;
  findByVersion(documentPublicId: PublicId, version: number): Promise<KnowledgeDocumentRevision | null>;
}

export interface ScheduledPublishingRepository extends Repository<ScheduledPublishing, ScheduledPublishingCreate> {
  findPendingBefore(now: string, request?: PageRequest): Promise<Page<ScheduledPublishing>>;
  findByTarget(targetType: string, targetPublicId: PublicId, request?: PageRequest): Promise<Page<ScheduledPublishing>>;
}

export interface PublicationRollbackRepository extends Repository<PublicationRollback, PublicationRollbackCreate> {
  findByTarget(targetType: string, targetPublicId: PublicId, request?: PageRequest): Promise<Page<PublicationRollback>>;
}

export interface KnowledgeSourceRepository extends Repository<KnowledgeSource, Omit<KnowledgeSource, 'publicId' | 'retrievedAt'>> {
  findByKind(kind: KnowledgeSource['kind'], request?: PageRequest): Promise<Page<KnowledgeSource>>;
  findByLocator(locator: string): Promise<KnowledgeSource | null>;
}

export interface SourceClaimRepository extends Repository<SourceClaim, Omit<SourceClaim, 'publicId'>> {
  findBySource(sourcePublicId: PublicId, request?: PageRequest): Promise<Page<SourceClaim>>;
}

export interface KnowledgePersistencePort {
  readonly documents: KnowledgeDocumentRepository;
  readonly documentRevisions: KnowledgeDocumentRevisionRepository;
  readonly scheduledPublishing: ScheduledPublishingRepository;
  readonly publicationRollbacks: PublicationRollbackRepository;
  readonly sources: KnowledgeSourceRepository;
  readonly claims: SourceClaimRepository;
}