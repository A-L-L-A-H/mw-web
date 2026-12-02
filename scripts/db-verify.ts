import fs from 'node:fs';
import path from 'node:path';
import { seedDataset } from './seed';

const root = process.cwd();
const decisionPath = path.join(root, 'pocketbase', 'schema-decision.json');
const migrationsDir = path.join(root, 'pocketbase', 'pb_migrations');
const decision = JSON.parse(fs.readFileSync(decisionPath, 'utf8')) as {
  readonly collectionCount: number;
  readonly migrationIds: readonly string[];
};
const migrations = fs.existsSync(migrationsDir)
  ? fs.readdirSync(migrationsDir).filter((file) => file.endsWith('.js')).sort()
  : [];
const missingMigrations = decision.migrationIds.filter((id) => !migrations.some((file) => file.startsWith(`${id}_`)));
const publicIds = seedDataset.records.map((record) => record.publicId);
const duplicatePublicIds = publicIds.filter((id, index) => publicIds.indexOf(id) !== index);
const badReferences = seedDataset.records
  .filter((record) => record.collection === 'concept_relationships')
  .filter((record) => {
    const from = String(record.values.from_concept ?? '');
    const to = String(record.values.to_concept ?? '');
    return !publicIds.includes(from) || !publicIds.includes(to);
  })
  .map((record) => record.publicId);
const illegalStatuses = seedDataset.records
  .filter((record) => record.collection === 'contribution_proposals')
  .filter((record) => record.values.proposal_type !== 'decision')
  .map((record) => record.publicId);
const result = {
  command: 'db:verify',
  schemaDecisionCollectionCount: decision.collectionCount,
  expectedMigrations: decision.migrationIds.length,
  observedMigrations: migrations.length,
  missingMigrations,
  seedRecordCount: seedDataset.records.length,
  duplicatePublicIds,
  brokenRelationshipReferences: badReferences,
  nonCanonicalProposalTypes: illegalStatuses,
  illustrative: seedDataset.illustrative,
  ok: missingMigrations.length === 0 && duplicatePublicIds.length === 0 && badReferences.length === 0 && illegalStatuses.length === 0,
  note: 'Offline verification of local schema decision and seed dataset; no live database was queried.',
};
console.log(JSON.stringify(result, null, 2));
if (!result.ok) process.exit(1);
