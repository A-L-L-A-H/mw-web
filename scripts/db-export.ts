import fs from 'node:fs';
import path from 'node:path';
import { seedDataset } from './seed';

const dryRun = process.argv.includes('--dry-run');
const target = path.join(process.cwd(), 'evidence', 'db-export.json');
if (!dryRun) fs.mkdirSync(path.dirname(target), { recursive: true });
if (!dryRun) fs.writeFileSync(target, `${JSON.stringify(seedDataset, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({
  command: 'db:export',
  dryRun,
  recordCount: seedDataset.records.length,
  target: dryRun ? null : target,
  note: dryRun
    ? 'Dry run validates the local export dataset; no database connection was opened and no file was written.'
    : 'Exported the local validated dataset only; no live provider export was performed.',
}, null, 2));
