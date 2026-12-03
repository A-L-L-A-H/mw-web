import { PERMISSIONS, ROLE_PERMISSIONS } from '@allah-com/authorization';

export interface PolicySubject {
  readonly role?: string;
  readonly permissions?: readonly string[];
  readonly sessionExpired?: boolean;
}

export function isAllowed(subject: PolicySubject | null | undefined, permission: string): boolean {
  if (!subject || subject.sessionExpired) return false;
  if (!(PERMISSIONS as readonly string[]).includes(permission)) return false;
  // Mirrors createPermissionChecker: administrators inherit every permission.
  if (subject.role === 'ADMIN' || subject.role === 'SUPER_ADMIN') return true;
  const granted = [...(ROLE_PERMISSIONS[subject.role ?? ''] ?? []), ...(subject.permissions ?? [])];
  return granted.includes(permission);
}
