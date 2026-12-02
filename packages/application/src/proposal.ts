export type ProposalStatus = 'draft' | 'submitted' | 'in-review' | 'accepted' | 'rejected';

const allowed: Readonly<Record<ProposalStatus, readonly ProposalStatus[]>> = {
  draft: ['submitted'],
  submitted: ['in-review', 'rejected'],
  'in-review': ['accepted', 'rejected'],
  accepted: [],
  rejected: [],
};

export function submitProposal(current: ProposalStatus, next: ProposalStatus): ProposalStatus {
  if (!allowed[current].includes(next)) throw new Error(`invalid proposal transition ${current} -> ${next}`);
  return next;
}
