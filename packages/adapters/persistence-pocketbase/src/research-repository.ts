import { createMappedRepository, type ProviderRecord, type RecordGateway } from './mapped-repository';

export interface MappedResearchClaim {
  readonly publicId: string;
  readonly providerId: string;
  readonly statement: string;
  readonly verificationStatus: 'unverified' | 'needs-review' | 'verified' | 'disputed';
  readonly evidenceCount: number;
}

function mapClaim(record: ProviderRecord): MappedResearchClaim {
  return {
    publicId: record.public_id,
    providerId: record.id,
    statement: String(record.statement ?? ''),
    verificationStatus: record.verification_status as MappedResearchClaim['verificationStatus'],
    evidenceCount: Number(record.evidence_count ?? 0),
  };
}

export function createResearchRepository(gateway: RecordGateway) {
  return {
    ...createMappedRepository(gateway, 'research_claims', mapClaim),
    listRevisions: createMappedRepository(gateway, 'research_revisions', (record) => ({
      publicId: record.public_id,
      providerId: record.id,
      recordPublicId: String(record.record_public_id ?? ''),
      rationale: String(record.rationale ?? ''),
    })),
  };
}
