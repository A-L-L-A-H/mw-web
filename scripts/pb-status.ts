import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const version = fs.readFileSync(path.join(root, 'pocketbase', 'version.lock'), 'utf8').trim();
const dir = path.join(root, 'pocketbase', 'pb_migrations');
const migrations = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort() : [];
const configured = process.env.PB_URL_INTERNAL ?? null;
const result = {
  command: 'pb:status',
  pinnedVersion: version,
  migrationCount: migrations.length,
  configuredEndpoint: configured,
  endpointReachable: false,
  note: configured
    ? 'PB_URL_INTERNAL is set; live endpoint probing is not performed by this status command.'
    : 'PB_URL_INTERNAL is not set; status reports local schema state only.',
};
console.log(JSON.stringify(result, null, 2));
