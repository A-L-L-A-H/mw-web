export interface NotificationItem {
  readonly publicId: string;
  readonly message: string;
  readonly read: boolean;
}

export function NotificationCenter({ items }: { readonly items: readonly NotificationItem[] }) {
  const unread = items.filter((item) => !item.read).length;
  return (
    <section aria-label="Notification center">
      <h2>Notifications</h2>
      <p>{unread} unread</p>
      <ul>{items.map((item) => <li key={item.publicId}>{item.message}</li>)}</ul>
    </section>
  );
}
