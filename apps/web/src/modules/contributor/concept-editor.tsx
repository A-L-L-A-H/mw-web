export function ConceptEditor({ conceptId }: { readonly conceptId: string }) {
  return <form aria-label="Concept editor"><label>Concept ID<input name="conceptId" value={conceptId} readOnly /></label><label>Label<input name="label" /></label></form>;
}
