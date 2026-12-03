import { describe, expect, test } from 'bun:test';
import { createPermissionChecker, type RoleRepositoryLike } from './permissions';

function repos(userRoles: Record<string, readonly string[]> = {}): RoleRepositoryLike {
  return {
    getRolesForUser: async (userId) => userRoles[userId] ?? ['VIEWER'],
    getRole: async (name) => ({ name, permissions: name === 'VIEWER' ? ['ontology.read'] : [] }),
  };
}

describe('permission checker', () => {
  test('hasRole checks assigned roles', async () => {
    const checker = createPermissionChecker({ repositories: repos({ u1: ['EDITOR'] }) });
    expect(await checker.hasRole('u1', 'EDITOR')).toBe(true);
    expect(await checker.hasRole('u1', 'ADMIN')).toBe(false);
  });

  test('hasPermission honors ADMIN inheritance and viewer denial', async () => {
    const checker = createPermissionChecker({ repositories: repos({ admin: ['ADMIN'], viewer: ['VIEWER'] }) });
    expect(await checker.hasPermission('admin', 'ontology.concept.create')).toBe(true);
    expect(await checker.hasPermission('viewer', 'ontology.concept.create')).toBe(false);
    expect(await checker.hasPermission('viewer', 'ontology.read')).toBe(true);
  });

  test('TTL caching and invalidation', async () => {
    let roles: readonly string[] = ['VIEWER'];
    let calls = 0;
    const checker = createPermissionChecker({
      repositories: {
        getRolesForUser: async () => { calls += 1; return roles; },
        getRole: async (name) => ({ name, permissions: [] }),
      },
    });
    expect(await checker.hasRole('u2', 'EDITOR')).toBe(false);
    expect(await checker.hasRole('u2', 'EDITOR')).toBe(false);
    expect(calls).toBe(1);
    roles = ['EDITOR'];
    checker.invalidate('u2');
    expect(await checker.hasRole('u2', 'EDITOR')).toBe(true);
  });
});
