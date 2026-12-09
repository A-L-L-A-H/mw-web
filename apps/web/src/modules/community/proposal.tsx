import { Button, Alert } from '@moonwitness/ui';

export function GovernanceProposalUI({ proposalId }: { readonly proposalId: string }) {
  return (
    <section aria-label="Governance proposal">
      <h2>Proposal {proposalId}</h2>
      <Button type="button">Review</Button>
      <Alert variant="info">Proposal details and voting controls will be implemented here.</Alert>
    </section>
  );
}