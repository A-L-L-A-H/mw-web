import { Field, Input, Button, Label } from '@moonwitness/ui';

export function ConceptEditor({ conceptId }: { readonly conceptId: string }) {
  return (
    <form aria-label="Concept editor">
      <Field label="Concept ID" htmlFor="concept-id">
        <Input id="concept-id" name="conceptId" value={conceptId} readOnly />
      </Field>
      <Field label="Label" htmlFor="concept-label">
        <Input id="concept-label" name="label" />
      </Field>
      <Button type="submit">Save</Button>
    </form>
  );
}