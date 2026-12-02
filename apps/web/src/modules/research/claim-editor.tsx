export function ResearchClaimEditor({ projectId }: { readonly projectId: string }) {
  return <form aria-label="Research claim editor"><label>Project<input name="projectId" value={projectId} readOnly /></label><label>Claim<textarea name="claim" /></label></form>;
}
