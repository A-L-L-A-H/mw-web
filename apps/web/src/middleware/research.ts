export const researchPermission = 'research.read';
export function canAccessResearch(permissions: readonly string[]): boolean {
  return permissions.includes(researchPermission);
}
