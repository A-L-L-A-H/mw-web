import Client from 'pocketbase';

function escapeFilterValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

interface UserRolesOptions {
  readonly endpoint: string;
  readonly adminToken: string;
}

/**
 * Resolves the RBAC role names for an authenticated user via the
 * user_roles junction (user_roles.member -> member_profiles.user -> auth user).
 * Unknown schema or transport failures degrade to an empty list, which the
 * permission middleware treats as the MEMBER baseline rather than a hard error.
 */
export function createPocketBaseUserRoles(
  options: UserRolesOptions,
): (userId: string) => Promise<readonly string[]> {
  const pb = new Client(options.endpoint);
  pb.authStore.save(options.adminToken, null);

  return async (userId: string) => {
    if (!userId) return [];
    try {
      const rows = await pb.collection('user_roles').getFullList({
        filter: `member.user = "${escapeFilterValue(userId)}"`,
        expand: 'role',
      });
      const names = new Set<string>();
      for (const row of rows) {
        const expanded = (row as { expand?: { role?: { name?: unknown } } }).expand?.role;
        if (typeof expanded?.name === 'string' && expanded.name) names.add(expanded.name);
      }
      return [...names];
    } catch {
      return [];
    }
  };
}
