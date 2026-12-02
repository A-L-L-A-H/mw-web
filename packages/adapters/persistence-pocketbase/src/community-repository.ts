import { createMappedRepository, type ProviderRecord, type RecordGateway } from './mapped-repository';

export interface MappedMemberProfile {
  readonly publicId: string;
  readonly providerId: string;
  readonly displayName: string;
  readonly role: string;
}

function mapMember(record: ProviderRecord): MappedMemberProfile {
  return {
    publicId: record.public_id,
    providerId: record.id,
    displayName: String(record.display_name ?? ''),
    role: String(record.role ?? 'member'),
  };
}

export function createCommunityRepository(gateway: RecordGateway) {
  return {
    ...createMappedRepository(gateway, 'member_profiles', mapMember),
    listDiscussions: createMappedRepository(gateway, 'discussions', (record) => ({
      publicId: record.public_id,
      providerId: record.id,
      title: String(record.title ?? ''),
    })),
  };
}
