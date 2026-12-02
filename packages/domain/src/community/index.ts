import type { PublicId } from '../shared/public-id';

export type Role = 'guest' | 'member' | 'contributor' | 'researcher' | 'editor' | 'moderator' | 'admin';
export type ProposalStatus = 'draft' | 'open' | 'accepted' | 'rejected';

export interface MemberProfile {
  readonly publicId: PublicId;
  readonly displayName: string;
  readonly roles: readonly Role[];
}

export interface GovernanceProposal {
  readonly publicId: PublicId;
  readonly proposerPublicId: PublicId;
  readonly proposalType: 'policy' | 'ontology' | 'content' | 'research';
  readonly status: ProposalStatus;
  readonly title: string;
}

export function assertRoleAuthorization(actor: MemberProfile, required: Role): void {
  const rank: Record<Role, number> = {
    guest: 0, member: 1, contributor: 2, researcher: 2, editor: 3, moderator: 4, admin: 5,
  };
  if (!actor.roles.some((role) => rank[role] >= rank[required])) throw new Error('insufficient role');
}

export function assertProposalInvariant(proposal: GovernanceProposal): void {
  if (!proposal.title.trim()) throw new Error('proposal title required');
  if (proposal.status === 'accepted' || proposal.status === 'rejected') {
    if (!proposal.proposerPublicId) throw new Error('resolved proposal requires proposer');
  }
}
