import { minimumCoverage, seedDataset } from './seed';

const dryRun = process.argv.includes('--dry-run');
const counts = seedDataset.counts;
const coverage = {
  concepts: counts.concepts ?? 0,
  relationships: counts.concept_relationships ?? 0,
  documents: counts.knowledge_documents ?? 0,
  references: counts.sources ?? 0,
  collections: counts.collections ?? 0,
  researchProjects: counts.research_projects ?? 0,
  discussions: counts.discussions ?? 0,
  proposals: counts.contribution_proposals ?? 0,
};
const failures = Object.entries(minimumCoverage)
  .filter(([key, minimum]) => (coverage[key as keyof typeof coverage] ?? 0) < minimum)
  .map(([key, minimum]) => `${key}: ${coverage[key as keyof typeof coverage] ?? 0} < ${minimum}`);
const everyRecordIllustrative = seedDataset.records.every((record) => record.values.illustrative === true);
const canonicalDecisionType = seedDataset.records.some(
  (record) => record.collection === 'proposal_types' && record.values.name === 'decision' && record.values.is_canonical === true,
);
const translations = seedDataset.records.some(
  (record) => record.collection === 'concepts' && ['id', 'en', 'ar'].every((key) => Boolean((record.values.labels as Record<string, string>)[key])),
);
const result = {
  command: 'db:seed',
  dryRun,
  illustrative: seedDataset.illustrative,
  recordCount: seedDataset.records.length,
  coverage,
  minimumCoverage,
  everyRecordIllustrative,
  canonicalDecisionType,
  idEnArTranslations: translations,
  failures,
  note: dryRun
    ? 'Dry run builds and validates the seed dataset; no database was changed.'
    : 'No authenticated database endpoint was provided; no database was changed.',
};
console.log(JSON.stringify(result, null, 2));
if (failures.length || !everyRecordIllustrative || !canonicalDecisionType || !translations) process.exit(1);
