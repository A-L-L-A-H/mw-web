import { canAccessContributor } from '../../middleware/contributor';

export function ContributorShell({ permissions }: { readonly permissions: readonly string[] }) {
  if (!canAccessContributor(permissions)) {
    return <section aria-label="Access denied">Contributor access required.</section>;
  }
  return <section aria-label="Contributor workspace"><h1>Contributor Workspace</h1><p>Edit concepts, relationships, and sources.</p></section>;
}
