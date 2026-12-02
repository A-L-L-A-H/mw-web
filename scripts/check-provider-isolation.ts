import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const roots = ['apps/web', 'apps/api', 'packages/domain', 'packages/application', 'packages/ports', 'packages/contracts'];
const extensions = ['.ts', '.tsx', '.js', '.jsx', '.vue', '.svelte'];
const files: string[] = [];
function walk(dir: string): void {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (extensions.includes(path.extname(entry.name))) files.push(full);
  }
}
for (const dir of roots) walk(path.join(root, dir));
const forbidden = /pocketbase|pb_|\$extend|getFirstListItem/i;
const violations = files.flatMap((file) => {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  return fs.readFileSync(file, 'utf8').split(/\r?\n/).flatMap((line, index) => forbidden.test(line) ? [`${rel}:${index + 1}`] : []);
});
console.log(JSON.stringify({ ok: violations.length === 0, filesScanned: files.length, violations }));
if (violations.length) process.exit(1);
