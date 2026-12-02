import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sawProjectRoot = fs.existsSync(path.join(root, 'rules', 'structure.json'));
if (!sawProjectRoot) {
  console.error('dependency-direction check must run from the repository root');
  process.exit(2);
}

const rules = JSON.parse(fs.readFileSync(path.join(root, 'rules', 'structure.json'), 'utf8')) as {
  forbiddenImports: { from: string; to: string }[];
};
const roots = ['apps', 'packages'];
const extensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];
const sourceFiles: string[] = [];

function walk(dir: string): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (extensions.includes(path.extname(entry.name))) sourceFiles.push(full);
  }
}
for (const dir of roots) {
  if (fs.existsSync(path.join(root, dir))) walk(path.join(root, dir));
}

function globToRegExp(glob: string): RegExp {
  const escaped = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '.*').replace(/\*/g, '[^/]*');
  return new RegExp(`^${escaped}$`);
}
function repoPath(file: string): string {
  return path.relative(root, file).replace(/\\/g, '/');
}
function matchesGlob(value: string, glob: string): boolean {
  return globToRegExp(glob).test(value);
}
function targetMatches(specifier: string, target: string): boolean {
  if (target === 'pocketbase') return specifier === 'pocketbase' || specifier.startsWith('pocketbase/');
  if (target === 'packages/adapters/**') return /^@allah-com\/adapters(?:\/|$)/.test(specifier) || specifier.includes('packages/adapters/');
  return specifier.includes(target.replace(/\/\*\*$/, ''));
}

const importPattern = /(?:from\s*|import\s*\(|require\s*\()\s*['"]([^'"]+)['"]/g;
const violations: { file: string; line: number; from: string; to: string; specifier: string }[] = [];
for (const file of sourceFiles) {
  const rel = repoPath(file);
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    for (const match of line.matchAll(importPattern)) {
      const specifier = match[1] ?? '';
      for (const rule of rules.forbiddenImports) {
        if (matchesGlob(rel, rule.from) && targetMatches(specifier, rule.to)) {
          violations.push({ file: rel, line: index + 1, from: rule.from, to: rule.to, specifier });
        }
      }
    }
  }
}

const result = {
  ok: violations.length === 0,
  filesScanned: sourceFiles.length,
  forbiddenImportRules: rules.forbiddenImports.length,
  violations,
};

fs.mkdirSync(path.join(root, '.plan', '20261202-073946-allah-com-mvp'), { recursive: true });
const output = path.join(root, 'dependency-direction-part1.json');
fs.writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result));
if (violations.length) process.exit(1);
