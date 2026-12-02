export function DiscussionUI({ topic }: { readonly topic: string }) {
  return <section aria-label="Discussion"><h2>{topic}</h2><form><label>Comment<textarea name="comment" /></label><button type="submit">Post</button></form></section>;
}
