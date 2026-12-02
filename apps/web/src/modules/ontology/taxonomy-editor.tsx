export function TaxonomyEditor({ taxonomyId }: { readonly taxonomyId: string }) {
  return <form aria-label="Taxonomy editor"><label>Taxonomy<input name="taxonomyId" value={taxonomyId} readOnly /></label><label>Label<input name="label" /></label></form>;
}
