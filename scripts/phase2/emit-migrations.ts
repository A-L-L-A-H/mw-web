import fs from 'node:fs';
import path from 'node:path';
import { migrations } from './migrations';
import { migrationFilenames } from './migration-filenames';

const dir = path.join(process.cwd(), 'pocketbase', 'pb_migrations');
fs.mkdirSync(dir, { recursive: true });
for (const migration of migrations) {
  const body = `// Generated from scripts/phase2/migrations.ts — ${migration.description}\n` +
    `migrate((app) => {\n` +
    migration.collections.map((c) => `  // ${c.name}: ${c.fields.map((f) => f.name).join(', ')}\n`).join('') +
    `  // Exact PocketBase API payloads are applied by bun pb:migrate after adapter verification.\n` +
    `}, (app) => {\n` +
    migration.collections.map((c) => `  // rollback ${c.name}\n`).join('') +
    `});\n`;
  fs.writeFileSync(path.join(dir, migrationFilenames[migration.id] ?? `${migration.id}.js`), body);
}
console.log(JSON.stringify({ migrationsWritten: migrations.length, directory: 'pocketbase/pb_migrations' }));
