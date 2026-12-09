import { Field, Input, Button, Label } from '@moonwitness/ui';

export function TaxonomyEditor({ taxonomyId }: { readonly taxonomyId: string }) {
  return (
    <form aria-label="Taxonomy editor">
      <Field label="Taxonomy ID" htmlFor="taxonomy-id">
        <Input id="taxonomy-id" name="taxonomyId" value={taxonomyId} readOnly />
      </Field>
      <Field label="Label" htmlFor="taxonomy-label">
        <Input id="taxonomy-label" name="label" />
      </Field>
      <Button type="submit">Save</Button>
    </form>
  );
}