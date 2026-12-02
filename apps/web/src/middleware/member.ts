export const memberPermission = 'ontology.read';
export function canAccessMember(permissions: readonly string[]): boolean {
  return permissions.includes(memberPermission);
}
