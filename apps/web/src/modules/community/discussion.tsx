import { Field, Textarea, Button, Label } from '@moonwitness/ui';

export function DiscussionUI({ topic }: { readonly topic: string }) {
  return (
    <section aria-label="Discussion">
      <h2>{topic}</h2>
      <form>
        <Field label="Comment" htmlFor="discussion-comment">
          <Textarea id="discussion-comment" name="comment" />
        </Field>
        <Button type="submit">Post</Button>
      </form>
    </section>
  );
}