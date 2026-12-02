import type { AuthAdapter } from '../apps/api/src/auth/adapter';

export interface BootstrapAdminOptions {
  readonly email: string;
  readonly name: string;
  readonly password: string;
  readonly allowWhenConfigured: boolean;
}

export async function bootstrapAdmin(adapter: AuthAdapter, options: BootstrapAdminOptions) {
  if (!options.allowWhenConfigured) {
    throw new Error('admin bootstrap is disabled; explicit operator confirmation is required');
  }
  if (!options.email || !options.password) throw new Error('email and password required');
  const user = await adapter.createUser(options);
  return { userId: user.id, email: user.email, role: 'admin' };
}

const dryRun = process.argv.includes('--dry-run');
if (import.meta.main) {
  console.log(JSON.stringify({
    command: 'auth:bootstrap-admin',
    dryRun,
    status: 'requires-explicit-operator-confirmation',
    note: 'This command never fabricates an admin. Run with a configured adapter and explicit confirmation.',
  }, null, 2));
}
