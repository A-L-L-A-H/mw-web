export type UserRole = 'ADMIN' | 'SUPER_ADMIN' | 'EDITOR' | 'VIEWER' | 'RESEARCHER' | 'MODERATOR' | 'MEMBER';

export function canCreateConcept(role?: UserRole): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'EDITOR';
}

export function canModerate(role?: UserRole): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'MODERATOR';
}
