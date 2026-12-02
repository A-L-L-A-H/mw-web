export interface ResearchClaim {
  readonly publicId: string;
  readonly projectPublicId: string;
  readonly statement: string;
  readonly status: 'unverified' | 'needs-review' | 'verified' | 'disputed';
}

export function assertResearchClaim(claim: ResearchClaim): void {
  if (!claim.publicId || !claim.projectPublicId || !claim.statement.trim()) throw new Error('incomplete research claim');
}
