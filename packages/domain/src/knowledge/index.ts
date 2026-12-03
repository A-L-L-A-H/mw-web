import type { PublicId } from '../shared/public-id';
import type { Locale } from '../concept';

export type DocumentFormat = 'markdown' | 'html' | 'plain';

/**
 * Publication state stored in the `knowledge_documents.status` column.
 * Distinct from the editorial `DocumentStatus` (draft | in_review | approved |
 * published | archived) used by the editorial workflow modules: the collection
 * stores `review`, not `in_review`/`approved`.
 */
export type KnowledgeDocumentStatus = 'draft' | 'review' | 'published' | 'archived';

export interface KnowledgeDocument {
  readonly publicId: PublicId;
  readonly locale: Locale;
  readonly title: string;
  readonly slug: string;
  readonly content: string;
  readonly format: DocumentFormat;
  readonly status: KnowledgeDocumentStatus;
  readonly authorPublicId: PublicId;
  readonly publishedAt: string | null;
  readonly tags: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface KnowledgeDocumentRevision {
  readonly publicId: PublicId;
  readonly documentPublicId: PublicId;
  readonly version: number;
  readonly previousState: Record<string, unknown> | null;
  readonly newState: Record<string, unknown>;
  readonly rationale: string | null;
  readonly actorPublicId: PublicId;
  readonly createdAt: string;
}

export interface ScheduledPublishing {
  readonly publicId: PublicId;
  readonly locale: Locale;
  readonly targetType: 'concept' | 'document' | 'research';
  readonly targetPublicId: PublicId;
  readonly action: 'publish' | 'unpublish' | 'archive';
  readonly scheduledAt: string;
  readonly status: 'pending' | 'executed' | 'failed' | 'cancelled';
  readonly createdBy: PublicId;
  readonly executedAt: string | null;
  readonly errorMessage: string | null;
}

export interface PublicationRollback {
  readonly publicId: PublicId;
  readonly locale: Locale;
  readonly targetType: 'concept' | 'document' | 'research';
  readonly targetPublicId: PublicId;
  readonly rollbackToVersion: number;
  readonly reason: string;
  readonly initiatedBy: PublicId;
  readonly status: 'pending' | 'executed' | 'failed' | 'cancelled';
  readonly createdAt: string;
  readonly executedAt: string | null;
}

export interface KnowledgeSource {
  readonly publicId: PublicId;
  readonly title: string;
  readonly kind: 'scripture' | 'hadith' | 'scholarly' | 'web' | 'dataset' | 'observation';
  readonly locale: Locale;
  readonly locator: string;
  readonly publishedAt: string | null;
  readonly retrievedAt: string;
  readonly status: 'unverified' | 'needs-review' | 'verified' | 'disputed';
}

export interface SourceClaim {
  readonly publicId: PublicId;
  readonly sourcePublicId: PublicId;
  readonly statement: string;
  readonly confidence: 'low' | 'medium' | 'high';
}

export function assertSourceInvariant(source: KnowledgeSource): void {
  if (!source.title.trim() || !source.locator.trim()) throw new Error('source title and locator required');
  if (source.status === 'verified' && !source.publishedAt) throw new Error('verified source requires publication date');
}

export function assertClaimInvariant(claim: SourceClaim, source: KnowledgeSource): void {
  if (claim.sourcePublicId !== source.publicId) throw new Error('claim source mismatch');
  if (!claim.statement.trim()) throw new Error('claim statement required');
  assertSourceInvariant(source);
}

export function assertKnowledgeDocumentInvariant(document: KnowledgeDocument): void {
  if (!document.title.trim()) throw new Error('document title required');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(document.slug)) throw new Error('document slug must be canonical');
  if (!document.content.trim()) throw new Error('document content required');
  if (!['markdown', 'html', 'plain'].includes(document.format)) throw new Error('invalid document format');
  if (!['draft', 'review', 'published', 'archived'].includes(document.status)) throw new Error('invalid document status');
  if (document.status === 'published' && !document.publishedAt) throw new Error('published document requires publication date');
}

/**
 * Allowed publication-state moves for the stored knowledge document status.
 * `review` is the on-disk spelling of the editorial `in_review` state.
 */
const knowledgeDocumentTransitions: Readonly<Record<KnowledgeDocumentStatus, readonly KnowledgeDocumentStatus[]>> = {
  draft: ['review', 'archived'],
  review: ['draft', 'published', 'archived'],
  published: ['archived', 'review'],
  archived: ['draft', 'review'],
};

export function transitionKnowledgeDocument(
  document: KnowledgeDocument,
  next: KnowledgeDocumentStatus,
): KnowledgeDocument {
  if (!knowledgeDocumentTransitions[document.status].includes(next)) {
    throw new Error(`invalid transition ${document.status} -> ${next}`);
  }
  return { ...document, status: next, updatedAt: new Date().toISOString() };
}

/** Fields captured by a document revision snapshot. */
export function documentRevisionState(document: KnowledgeDocument): Record<string, unknown> {
  return {
    title: document.title,
    content: document.content,
    format: document.format,
    status: document.status,
    tags: document.tags,
    publishedAt: document.publishedAt,
  };
}

/**
 * Build a revision payload for a document edit. The repository assigns the
 * public id and increments the version.
 */
export function buildDocumentRevision(
  document: KnowledgeDocument,
  newState: Partial<KnowledgeDocument>,
  actorPublicId: PublicId,
  rationale: string | null = null,
): Omit<KnowledgeDocumentRevision, 'publicId' | 'version'> {
  return {
    documentPublicId: document.publicId,
    previousState: documentRevisionState(document),
    newState: documentRevisionState({ ...document, ...newState }),
    rationale,
    actorPublicId,
    createdAt: new Date().toISOString(),
  };
}