import { canAccessEditorial } from '../../middleware/editorial';

export interface EditorialQueueItem {
  readonly documentPublicId: string;
  readonly title: string;
  readonly status: 'draft' | 'in_review' | 'approved' | 'published';
}

export function EditorialShell({ permissions, items }: { readonly permissions: readonly string[]; readonly items: readonly EditorialQueueItem[] }) {
  if (!canAccessEditorial(permissions)) {
    return <section aria-label="Access denied">Editorial access required.</section>;
  }
  return (
    <section aria-label="Editorial workspace">
      <h1>Editorial Workspace</h1>
      <h2>Review Queue</h2>
      <ul>{items.map((item) => <li key={item.documentPublicId}>{item.title} — {item.status}</li>)}</ul>
      <h2>Document Editor</h2>
      <p>Draft, review, translate, and publish documents from one editorial surface.</p>
    </section>
  );
}
