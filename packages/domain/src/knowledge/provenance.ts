export interface ProvenanceRecord {
  readonly sourcePublicId: string;
  readonly locator: string;
  readonly retrievedAt: string;
  readonly status: 'unverified' | 'needs-review' | 'verified' | 'disputed';
}

export function assertProvenance(record: ProvenanceRecord): void {
  if (!record.sourcePublicId || !record.locator || !record.retrievedAt) throw new Error('incomplete provenance record');
}
