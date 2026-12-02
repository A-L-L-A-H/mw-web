export function GovernanceProposalUI({ proposalId }: { readonly proposalId: string }) {
  return <section aria-label="Governance proposal"><h2>Proposal {proposalId}</h2><button type="button">Review</button></section>;
}
