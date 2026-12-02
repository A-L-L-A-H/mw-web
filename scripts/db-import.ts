import fs from 'node:fs';
import path from 'node:path';

const dryRun = process.argv.includes('--dry-run');
if (!dryRun) {
  console.error('db:import requires --dry-run in this environment; live import is not authorized');
  process.exit(1);
}
const target = path.join(process.cwd(), 'evidence', 'db-export.json');
const exists = fs.existsSync(target);
const records = exists ? (JSON.parse(fs.readFileSync(target, 'utf8')) as { records?: unknown[] }).records?.length ?? 0 : 0;
console.log(JSON.stringify({
  command: 'db:import:dry-run',
  dryRun: true,
  sourceExists: exists,
  recordCount: records,
  note: 'Validated import shape only; no database was changed.',
}, null, 2));
if (!exists) process.exit(1);
