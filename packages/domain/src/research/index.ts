import type { PublicId } from '../shared/public-id';

export type ResearchRecordKind = 'claim' | 'interpretation' | 'hypothesis' | 'conclusion';
export type ReviewStatus = 'draft' | 'review' | 'accepted' | 'challenged';

export interface ResearchRecord {
  readonly publicId: PublicId;
  readonly kind: ResearchRecordKind;
  readonly statement: string;
  readonly evidencePublicIds: readonly PublicId[];
  readonly revision: number;
  readonly status: ReviewStatus;
}

export function assertResearchInvariant(record: ResearchRecord): void {
  if (!record.statement.trim()) throw new Error('research statement required');
  if (record.revision < 1) throw new Error('research revision must be positive');
  if (record.kind === 'claim' && record.evidencePublicIds.length === 0) {
    throw new Error('claim requires evidence');
  }
}

export function nextRevision(record: ResearchRecord, statement: string): ResearchRecord {
  return { ...record, statement, revision: record.revision + 1, status: 'draft' };
}

export * from './csl';
