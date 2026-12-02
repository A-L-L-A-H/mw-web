import path from 'node:path';
import { seedDataset } from './seed';

const dryRun = process.argv.includes('--dry-run');
const target = path.join(process.cwd(), 'evidence', 'backup-manifest.json');
const manifest = {
  createdAt: '2026-12-02T07:50:00.000Z',
  source: 'local-validated-dataset',
  recordCount: seedDataset.records.length,
  provider: 'unconnected',
};
console.log(JSON.stringify({
  command: 'backup:create',
  dryRun,
  manifest,
  target: dryRun ? null : target,
  note: dryRun
    ? 'Dry run built a backup manifest; no file was written and no live provider was contacted.'
    : 'Local manifest only; no live provider backup was performed.',
}, null, 2));
