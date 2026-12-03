#!/usr/bin/env bun
import fs from 'node:fs';
import path from 'node:path';

interface MigrationResult {
  command: 'pb:migrate';
  dryRun: boolean;
  migrationCount: number;
  migrations: string[];
  applied: string[];
  failed: string[];
  errors: string[];
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');

  const root = process.cwd();
  const dir = path.join(root, 'pocketbase', 'pb_migrations');
  const dataDir = path.join(root, 'pocketbase', 'pb_data');
  const binary = path.join(root, 'pocketbase', 'bin', process.platform === 'win32' ? 'pocketbase.exe' : 'pocketbase');

  if (!fs.existsSync(dir)) {
    console.error('pocketbase/pb_migrations directory not found');
    process.exit(1);
  }
  if (!fs.existsSync(binary)) {
    console.error(`PocketBase binary not found: ${binary}`);
    process.exit(1);
  }

  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
  if (files.length === 0) {
    console.error('no PocketBase migrations found');
    process.exit(1);
  }

  if (dryRun) {
    // Syntax validation only — PocketBase CLI has no --dry-run for migrate up.
    // Use Bun's transpiler to catch JS syntax errors without executing.
    const failed: string[] = [];
    const errors: string[] = [];
    for (const file of files) {
      const code = fs.readFileSync(path.join(dir, file), 'utf8');
      try {
        new Function('migrate', 'app', 'Collection', 'TextField', 'SelectField', 'RelationField', 'DateField', 'JSONField', 'NumberField', 'EditorField', 'URLField', code);
      } catch (error) {
        failed.push(file);
        errors.push(`${file}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    const result: MigrationResult = {
      command: 'pb:migrate',
      dryRun: true,
      migrationCount: files.length,
      migrations: files,
      applied: files.filter((f) => !failed.includes(f)),
      failed,
      errors,
    };
    console.log(JSON.stringify(result, null, 2));
    if (failed.length > 0) process.exit(1);
    return;
  }

  // Real migration: delegate to PocketBase CLI (the authoritative migration runner).
  const proc = Bun.spawn([binary, 'migrate', 'up', '--dir', dataDir, '--migrationsDir', dir], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const stdout = await new Response(proc.stdout).text();
  const stderr = await new Response(proc.stderr).text();
  const exitCode = await proc.exited;

  // Determine which migrations are actually recorded in _migrations table.
  const applied: string[] = [];
  try {
    const Database = (await import('better-sqlite3')).default;
    const db = new Database(path.join(dataDir, 'data.db'), { readonly: true });
    const rows = db.prepare('SELECT file FROM _migrations').all() as Array<{ file: string }>;
    const recorded = new Set(rows.map((r) => r.file));
    db.close();
    for (const file of files) {
      if (recorded.has(file)) applied.push(file);
    }
  } catch {
    // If we cannot read SQLite, fall back to CLI output for applied names.
    for (const file of files) {
      if (stdout.includes(`Applied ${file}`)) applied.push(file);
    }
  }

  const failed = files.filter((f) => !applied.includes(f));
  const errors: string[] = [];
  if (exitCode !== 0) {
    errors.push(stderr.trim() || stdout.trim() || `PocketBase CLI exited with code ${exitCode}`);
  }

  const result: MigrationResult = {
    command: 'pb:migrate',
    dryRun: false,
    migrationCount: files.length,
    migrations: files,
    applied,
    failed,
    errors,
  };
  console.log(JSON.stringify(result, null, 2));
  if (exitCode !== 0) process.exit(1);
}

main().catch((error) => {
  console.error('Migration failed:', error);
  process.exit(1);
});
