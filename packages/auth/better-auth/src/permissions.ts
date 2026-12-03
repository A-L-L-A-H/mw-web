import { PERMISSIONS, ROLE_PERMISSIONS } from '../../../authorization/src/index';

export interface RoleData {
  readonly name: string;
  readonly permissions: readonly string[];
}

export interface RoleRepositoryLike {
  getRolesForUser(userId: string): Promise<readonly string[]>;
  getRole(name: string): Promise<RoleData | null>;
}

export interface PermissionCheckerOptions {
  readonly repositories: RoleRepositoryLike;
  readonly ttlMs?: number;
  readonly now?: () => number;
}

interface CacheEntry {
  readonly value: boolean;
  readonly expires: number;
}

export function createPermissionChecker(options: PermissionCheckerOptions) {
  const ttl = options.ttlMs ?? 60_000;
  const now = options.now ?? Date.now;
  const rolesCache = new Map<string, { value: readonly string[]; expires: number }>();
  const resultCache = new Map<string, CacheEntry>();

  const loadRoles = async (userId: string): Promise<readonly string[]> => {
    const entry = rolesCache.get(userId);
    if (entry && entry.expires > now()) return entry.value;
    const roles = await options.repositories.getRolesForUser(userId);
    rolesCache.set(userId, { value: roles, expires: now() + ttl });
    return roles;
  };

  const cached = async (key: string, compute: () => Promise<boolean>): Promise<boolean> => {
    const entry = resultCache.get(key);
    if (entry && entry.expires > now()) return entry.value;
    const value = await compute();
    resultCache.set(key, { value, expires: now() + ttl });
    return value;
  };

  return {
    async hasRole(userId: string, roleName: string): Promise<boolean> {
      return cached(`${userId}:role:${roleName}`, async () => (await loadRoles(userId)).includes(roleName));
    },
    async hasPermission(userId: string, permissionKey: string): Promise<boolean> {
      if (!(PERMISSIONS as readonly string[]).includes(permissionKey)) return false;
      return cached(`${userId}:perm:${permissionKey}`, async () => {
        const roles = await loadRoles(userId);
        for (const role of roles) {
          if (role === 'ADMIN' || role === 'SUPER_ADMIN') return true;
          const roleData = await options.repositories.getRole(role);
          if (roleData?.permissions.includes(permissionKey)) return true;
          if (ROLE_PERMISSIONS[role]?.includes(permissionKey)) return true;
        }
        return false;
      });
    },
    invalidate(userId?: string): void {
      if (!userId) {
        rolesCache.clear();
        resultCache.clear();
        return;
      }
      rolesCache.delete(userId);
      for (const key of [...resultCache.keys()]) {
        if (key.startsWith(`${userId}:`)) resultCache.delete(key);
      }
    },
  };
}

export { PERMISSIONS, ROLE_PERMISSIONS };
