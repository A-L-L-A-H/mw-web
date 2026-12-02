export const publicProposals = [
  { id: 'PROP-001', title: 'Add source citation guidance', status: 'open' },
  { id: 'PROP-002', title: 'Clarify concept relationship labels', status: 'review' },
] as const;

export function PublicProposals() {
  return <ul>{publicProposals.map((proposal) => <li key={proposal.id}>{proposal.title} — {proposal.status}</li>)}</ul>;
}
