export const editorialPermission = 'knowledge.document.publish';
export function canAccessEditorial(permissions: readonly string[]): boolean {
  return permissions.includes(editorialPermission);
}
