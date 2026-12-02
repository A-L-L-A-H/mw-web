import fs from 'node:fs';
import path from 'node:path';

const expectedFile = path.join(process.cwd(), 'evidence', 'db-export.json');
const exists = fs.existsSync(expectedFile);
let recordCount = 0;
if (exists) {
  const parsed = JSON.parse(fs.readFileSync(expectedFile, 'utf8')) as { records?: unknown[] };
  recordCount = parsed.records?.length ?? 0;
}
console.log(JSON.stringify({
  command: 'backup:verify',
  sourceExists: exists,
  recordCount,
  verified: exists && recordCount > 0,
  note: 'Verifies the local export artifact only; no live provider restore was performed.',
}, null, 2));
if (!exists || !recordCount) process.exit(1);
