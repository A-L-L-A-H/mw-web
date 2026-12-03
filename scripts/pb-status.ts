#!/usr/bin/env bun
import fs from 'node:fs';
import path from 'node:path';
import Client from 'pocketbase';

interface FieldVerification {
  collection: string;
  expectedCount: number;
  actualCount: number;
  missingFields: string[];
  status: 'ok' | 'missing' | 'error';
}

interface StatusResult {
  command: 'pb:status';
  pinnedVersion: string;
  migrationCount: number;
  configuredEndpoint: string | null;
  endpointReachable: boolean;
  migrationStatus: Array<{
    name: string;
    applied: boolean;
    version?: string;
    appliedAt?: string;
  }>;
  collections: string[];
  fieldVerification: FieldVerification[];
  errors: string[];
}

// Expected fields per content collection (excluding system id/created/updated)
const EXPECTED_FIELDS: Record<string, string[]> = {
  roles: ['name', 'description'],
  permissions: ['name', 'description'],
  role_permissions: ['role', 'permission'],
  member_profiles: ['public_id', 'display_name', 'user', 'locale'],
  user_roles: ['member', 'role'],
  concepts: ['public_id', 'slug', 'locale', 'status', 'labels', 'summary'],
  concept_revisions: ['public_id', 'concept', 'version', 'change_note', 'actor_public_id', 'created_at'],
  ontologies: ['public_id', 'locale', 'title', 'description', 'status'],
  taxonomies: ['public_id', 'locale', 'name', 'description', 'status', 'ontology', 'parent', 'sort_order'],
  classifications: ['public_id', 'locale', 'concept', 'taxonomy', 'kind', 'status'],
  relationship_types: ['public_id', 'locale', 'name', 'inverse_name', 'status'],
  concept_relationships: ['public_id', 'locale', 'from_concept', 'to_concept', 'relation_type', 'is_directed', 'status'],
  ontology_revisions: ['public_id', 'ontology', 'revision', 'snapshot', 'change_summary'],
  file_metadata: ['public_id', 'locale', 'storage_provider', 'storage_key', 'filename', 'mime_type', 'size', 'checksum', 'access_classification', 'owner_public_id', 'created_at'],
  research_claims: ['public_id', 'locale', 'statement', 'verification_status'],
  research_interpretations: ['public_id', 'locale', 'statement', 'claim'],
  research_hypotheses: ['public_id', 'locale', 'statement', 'status'],
  research_conclusions: ['public_id', 'locale', 'statement'],
  research_revisions: ['public_id', 'record', 'revision', 'previous_state', 'new_state', 'rationale', 'actor_public_id', 'created_at'],
  knowledge_documents: ['public_id', 'locale', 'title', 'slug', 'content', 'format', 'status', 'author_public_id', 'published_at', 'tags'],
  document_revisions: ['public_id', 'document', 'version', 'previous_state', 'new_state', 'rationale', 'actor_public_id', 'created_at'],
  sources: ['public_id', 'locale', 'type', 'title', 'author', 'reference', 'url', 'verification_status', 'metadata'],
  research_projects: ['public_id', 'locale', 'title', 'description', 'status', 'lead_public_id', 'started_at', 'completed_at'],
  discussions: ['public_id', 'locale', 'title', 'author', 'status', 'created_at'],
  posts: ['public_id', 'locale', 'discussion', 'author', 'content', 'created_at', 'parent_post'],
  proposals: ['public_id', 'locale', 'title', 'description', 'author', 'status', 'created_at', 'voting_starts_at', 'voting_ends_at'],
  votes: ['public_id', 'proposal', 'voter', 'choice', 'rationale', 'voted_at'],
  moderation_actions: ['public_id', 'locale', 'target_type', 'target_public_id', 'action', 'reason', 'moderator', 'created_at', 'expires_at'],
  audit_log: ['public_id', 'locale', 'event_type', 'actor_public_id', 'target_type', 'target_public_id', 'payload', 'ip_address', 'user_agent', 'created_at'],
  scheduled_publishing: ['public_id', 'locale', 'target_type', 'target_public_id', 'action', 'scheduled_at', 'status', 'created_by', 'executed_at', 'error_message'],
  publication_rollback: ['public_id', 'locale', 'target_type', 'target_public_id', 'rollback_to_version', 'reason', 'initiated_by', 'status', 'created_at', 'executed_at'],
};

async function main() {
  const root = process.cwd();
  const version = fs.readFileSync(path.join(root, 'pocketbase', 'version.lock'), 'utf8').trim();
  const dir = path.join(root, 'pocketbase', 'pb_migrations');
  const migrationFiles = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort() : [];

  const endpoint = process.env.POCKETBASE_ENDPOINT ?? 'http://localhost:8090';
  const token = process.env.POCKETBASE_ADMIN_TOKEN;

  const result: StatusResult = {
    command: 'pb:status',
    pinnedVersion: version,
    migrationCount: migrationFiles.length,
    configuredEndpoint: endpoint,
    endpointReachable: false,
    migrationStatus: [],
    collections: [],
    fieldVerification: [],
    errors: [],
  };

  // Read applied migrations from SQLite _migrations table directly
  const dbPath = path.join(root, 'pocketbase', 'pb_data', 'data.db');
  const appliedMigrations = new Map<string, { appliedAt: number }>();

  try {
    const Database = (await import('better-sqlite3')).default;
    const db = new Database(dbPath, { readonly: true });
    const rows = db.prepare('SELECT file, applied FROM _migrations ORDER BY applied').all() as Array<{ file: string; applied: number }>;
    for (const row of rows) {
      appliedMigrations.set(row.file, { appliedAt: row.applied });
    }
    db.close();
  } catch (e) {
    result.errors.push(`Could not read _migrations table: ${e instanceof Error ? e.message : String(e)}`);
  }

  if (!token) {
    result.errors.push('POCKETBASE_ADMIN_TOKEN not set; only local schema state reported');
  } else {
    const pb = new Client(endpoint);
    pb.authStore.save(token, null);

    try {
      await pb.health.check();
      result.endpointReachable = true;

      const collections = await pb.collections.getFullList();
      result.collections = collections.map((c: any) => c.name);
    } catch (error) {
      result.errors.push(`Failed to query PocketBase: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  // Verify field schemas via admin API when reachable
  if (result.endpointReachable && token) {
    const pb = new Client(endpoint);
    pb.authStore.save(token, null);
    for (const [collection, expected] of Object.entries(EXPECTED_FIELDS)) {
      try {
        const c = await pb.collections.getOne(collection);
        const actualFields: string[] = (c.fields ?? []).map((f: any) => f.name).filter((n: string) => n !== 'id');
        const missing = expected.filter((f) => !actualFields.includes(f));
        result.fieldVerification.push({
          collection,
          expectedCount: expected.length,
          actualCount: actualFields.length,
          missingFields: missing,
          status: missing.length === 0 ? 'ok' : 'missing',
        });
      } catch (error) {
        result.fieldVerification.push({
          collection,
          expectedCount: expected.length,
          actualCount: 0,
          missingFields: expected,
          status: 'error',
        });
      }
    }
  }

  // Build migration status
  for (const file of migrationFiles) {
    const applied = appliedMigrations.has(file);
    const info = appliedMigrations.get(file);
    result.migrationStatus.push({
      name: file,
      applied,
      appliedAt: info?.appliedAt ? new Date(info.appliedAt / 1000).toISOString() : undefined,
    });
  }

  console.log(JSON.stringify(result, null, 2));

  if (result.errors.length > 0 || result.fieldVerification.some((v) => v.status !== 'ok')) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Status check failed:', error);
  process.exit(1);
});
