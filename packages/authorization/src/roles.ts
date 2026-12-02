export const ROLES = [
  'MEMBER', 'CONTRIBUTOR', 'RESEARCHER', 'REVIEWER', 'EDITOR', 'MODERATOR', 'ADMIN', 'SUPER_ADMIN',
] as const;
export type Role = (typeof ROLES)[number];
