export function RelationshipEditor({ fromId }: { readonly fromId: string }) {
  return <form aria-label="Relationship editor"><label>From<input name="fromId" value={fromId} readOnly /></label><label>To<input name="toId" /></label></form>;
}
