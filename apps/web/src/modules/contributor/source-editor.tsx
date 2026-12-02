export function SourceEditor({ conceptId }: { readonly conceptId: string }) {
  return <form aria-label="Source editor"><label>Concept<input name="conceptId" value={conceptId} readOnly /></label><label>Source URL<input name="url" type="url" /></label></form>;
}
