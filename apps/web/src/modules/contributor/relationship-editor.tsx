import { Field, Input, Button, Label } from '@moonwitness/ui';

export function RelationshipEditor({ fromId }: { readonly fromId: string }) {
  return (
    <form aria-label="Relationship editor">
      <Field label="From" htmlFor="from-id">
        <Input id="from-id" name="fromId" value={fromId} readOnly />
      </Field>
      <Field label="To" htmlFor="to-id">
        <Input id="to-id" name="toId" />
      </Field>
      <Button type="submit">Save</Button>
    </form>
  );
}