import fs from 'node:fs';
import path from 'node:path';
import { expectedBaseCollections, expectedExtendedCollections, migrations } from './migrations';

const output = {
  adrId: 'ADR-006',
  decision: 'extended-collections',
  rejected: 'one generic JSON collection',
  migrationIds: migrations.map((m) => m.id),
  baseCollectionCount: expectedBaseCollections.length,
  baseCollections: expectedBaseCollections,
  extendedCollectionCount: expectedExtendedCollections.length,
  extendedCollections: expectedExtendedCollections,
  collectionCount: new Set(migrations.flatMap((m) => m.collections.map((c) => c.name))).size,
  stableIdentity: { publicIdField: 'public_id', providerIdField: 'pb_record_id' },
  accessPolicy: 'all collection API rules deny public access; API policy layer is authoritative',
};
const target = path.join(process.cwd(), 'pocketbase', 'schema-decision.json');
fs.writeFileSync(target, `${JSON.stringify(output, null, 2)}\n`);
console.log(JSON.stringify(output));
