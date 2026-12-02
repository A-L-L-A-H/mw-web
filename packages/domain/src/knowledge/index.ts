import type { PublicId } from '../shared/public-id';
import type { Locale } from '../concept';

export type SourceKind = 'scripture' | 'hadith' | 'scholarly' | 'web' | 'dataset' | 'observation';
export type SourceStatus = 'unverified' | 'needs-review' | 'verified' | 'disputed';

export interface KnowledgeSource {
  readonly publicId: PublicId;
  readonly title: string;
  readonly kind: SourceKind;
  readonly locale: Locale;
  readonly locator: string;
  readonly publishedAt: string | null;
  readonly retrievedAt: string;
  readonly status: SourceStatus;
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
