import type { PublicId } from '../shared/public-id';

export type DocumentStatus = 'draft' | 'in_review' | 'approved' | 'published' | 'archived';

export interface DocumentRevision {
  readonly publicId: PublicId;
  readonly documentPublicId: PublicId;
  readonly version: number;
  readonly body: string;
  readonly editorPublicId: PublicId;
}

export interface EditorialDocument {
  readonly publicId: PublicId;
  readonly title: string;
  readonly status: DocumentStatus;
  readonly currentVersion: number;
}

export function assertEditorialInvariant(document: EditorialDocument, revision: DocumentRevision): void {
  if (!document.title.trim() || !revision.body.trim()) throw new Error('document title and body required');
  if (revision.documentPublicId !== document.publicId) throw new Error('revision document mismatch');
  if (revision.version !== document.currentVersion) throw new Error('revision version mismatch');
}

export function transitionDocument(document: EditorialDocument, next: DocumentStatus): EditorialDocument {
  const allowed: Record<DocumentStatus, readonly DocumentStatus[]> = {
    draft: ['in_review', 'archived'],
    in_review: ['draft', 'approved'],
    approved: ['published', 'archived'],
    published: ['archived'],
    archived: [],
  };
  if (!allowed[document.status].includes(next)) throw new Error(`invalid transition ${document.status} -> ${next}`);
  return { ...document, status: next };
}
