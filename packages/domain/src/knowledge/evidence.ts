export interface EvidenceRecord {
  readonly publicId: string;
  readonly claimPublicId: string;
  readonly sourcePublicId: string;
  readonly quote: string;
}

export function assertEvidence(record: EvidenceRecord): void {
  if (!record.publicId || !record.claimPublicId || !record.sourcePublicId || !record.quote.trim()) throw new Error('incomplete evidence record');
}
