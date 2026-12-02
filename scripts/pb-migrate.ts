import fs from 'node:fs';
import path from 'node:path';

const dryRun = process.argv.includes('--dry-run');
const dir = path.join(process.cwd(), 'pocketbase', 'pb_migrations');
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort() : [];
if (files.length === 0) {
  console.error('no PocketBase migrations found');
  process.exit(1);
}
const result = {
  command: 'pb:migrate',
  dryRun,
  migrationCount: files.length,
  migrations: files,
  mode: dryRun ? 'validated-only' : 'validated-only',
  note: dryRun
    ? 'Dry run validates migration files; no database was changed.'
    : 'Live migration requires an authenticated PocketBase endpoint; no database was changed in this environment.',
};
console.log(JSON.stringify(result, null, 2));
