import { canAccessAdmin } from '../../middleware/admin';
import { AdminTabOverview } from './overview';
import { AdminTabUsers } from './users';
import { AdminTabRoles } from './roles';
import { AdminTabContent } from './content';
import { AdminTabModeration } from './moderation';
import { AdminTabSettings } from './settings';
import { AdminTabAuditLog } from './audit-log';
import { AdminTabBackup } from './backup';
import { AdminTabI18n } from './i18n';

export function AdminShell({ permissions }: { readonly permissions: readonly string[] }) {
  if (!canAccessAdmin(permissions)) {
    return <section aria-label="Access denied">Administrator access required.</section>;
  }
  return (
    <section aria-label="Admin workspace">
      <h1>Admin Workspace</h1>
      <AdminTabOverview />
      <AdminTabUsers />
      <AdminTabRoles />
      <AdminTabContent />
      <AdminTabModeration />
      <AdminTabSettings />
      <AdminTabAuditLog />
      <AdminTabBackup />
      <AdminTabI18n />
    </section>
  );
}
