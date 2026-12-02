export interface GovernanceDecisionRecord {
  readonly publicId: string;
  readonly proposalPublicId: string;
  readonly decision: 'accepted' | 'rejected';
  readonly rationale: string;
  readonly decidedBy: readonly string[];
}

export function assertDecisionRecord(record: GovernanceDecisionRecord): void {
  if (!record.publicId || !record.proposalPublicId || !record.rationale.trim() || record.decidedBy.length === 0) {
    throw new Error('incomplete governance decision record');
  }
}
