export const adminPermission = 'admin.access';
export function canAccessAdmin(permissions: readonly string[]): boolean {
  return permissions.includes(adminPermission);
}
