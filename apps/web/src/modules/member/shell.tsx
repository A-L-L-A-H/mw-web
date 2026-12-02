import { canAccessMember } from '../../middleware/member';

export function MemberShell({ permissions }: { readonly permissions: readonly string[] }) {
  if (!canAccessMember(permissions)) {
    return <section aria-label="Access denied">Member access required.</section>;
  }
  return <section aria-label="Member workspace"><h1>Member Workspace</h1><p>Your knowledge and participation hub.</p></section>;
}
