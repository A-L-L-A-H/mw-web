import type { DocumentStatus } from '@allah-com/domain';

export interface PublicationRevision {
  readonly revisionPublicId: string;
  readonly documentPublicId: string;
  readonly version: number;
  readonly status: DocumentStatus;
}

export function rollbackPublication(current: PublicationRevision, target: PublicationRevision): PublicationRevision {
  if (current.documentPublicId !== target.documentPublicId) throw new Error('rollback document mismatch');
  if (target.version >= current.version) throw new Error('rollback target must be an earlier version');
  return { ...current, revisionPublicId: target.revisionPublicId, version: target.version, status: 'draft' };
}
