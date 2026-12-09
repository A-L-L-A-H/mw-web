import { Field, Input, Button, Label } from '@moonwitness/ui';

export function SourceEditor({ conceptId }: { readonly conceptId: string }) {
  return (
    <form aria-label="Source editor">
      <Field label="Concept" htmlFor="source-concept-id">
        <Input id="source-concept-id" name="conceptId" value={conceptId} readOnly />
      </Field>
      <Field label="Source URL" htmlFor="source-url">
        <Input id="source-url" name="url" type="url" />
      </Field>
      <Button type="submit">Save</Button>
    </form>
  );
}