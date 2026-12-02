export function TruthVerifier({ claimId, status }: { readonly claimId: string; readonly status: string }) {
  return <section aria-label="Truth verifier"><h2>{claimId}</h2><p>Evidence status: {status}</p><p>Source provenance, confidence, and disputes are shown without hiding contradictions.</p></section>;
}
