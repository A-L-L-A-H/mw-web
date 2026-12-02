export const contributorPermission = 'ontology.concept.create';
export function canAccessContributor(permissions: readonly string[]): boolean {
  return permissions.includes(contributorPermission);
}
