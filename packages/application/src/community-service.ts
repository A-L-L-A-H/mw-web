import type { PersistencePort } from '@allah-com/ports';
import { assertRoleAuthorization, type MemberProfile, type Role } from '@allah-com/domain';

export class CommunityService {
  constructor(private readonly persistence: PersistencePort) {}

  async assertActorCan(actorPublicId: string, required: Role): Promise<void> {
    const actor = await this.persistence.repositories.community.findByPublicId(actorPublicId);
    if (!actor) throw new Error('actor not found');
    assertRoleAuthorization(actor as unknown as MemberProfile, required);
  }
}
