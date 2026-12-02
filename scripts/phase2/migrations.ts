import type { CollectionDefinition, FieldDefinition, MigrationDefinition } from './schema-model';
import { fields } from './schema-model';

function collection(name: string, extra: readonly FieldDefinition[] = [], indexes: readonly string[] = []): CollectionDefinition {
  return {
    name,
    fields: fields(...extra),
    indexes: ['CREATE UNIQUE INDEX idx_public_id ON {{name}} (public_id)', ...indexes],
    listRule: null,
    viewRule: null,
    createRule: null,
    updateRule: null,
    deleteRule: null,
  };
}

const text = (name: string, required = false): FieldDefinition => ({ name, type: 'text', required });
const rel = (name: string, collectionName: string): FieldDefinition => ({ name, type: 'relation', collection: collectionName });
const bool = (name: string): FieldDefinition => ({ name, type: 'bool' });
const number = (name: string): FieldDefinition => ({ name, type: 'number' });
const date = (name: string): FieldDefinition => ({ name, type: 'date' });
const json = (name: string): FieldDefinition => ({ name, type: 'json' });

export const migrations: readonly MigrationDefinition[] = [
  {
    id: '002',
    description: 'concepts and concept_revisions',
    collections: [
      collection('concepts', [text('slug', true), text('status', true), text('labels', true), text('summary')], ['CREATE INDEX idx_concepts_slug ON {{name}} (slug)']),
      collection('concept_revisions', [rel('concept', 'concepts'), number('version'), text('change_note', true), text('actor_public_id', true), date('created_at')]),
    ],
  },
  {
    id: '003',
    description: 'ontologies, taxonomies and classifications',
    collections: [
      collection('ontologies', [text('title', true), text('description')]),
      collection('taxonomies', [text('name', true), rel('ontology', 'ontologies')]),
      collection('classifications', [rel('concept', 'concepts'), rel('taxonomy', 'taxonomies'), text('kind', true)]),
      collection('relationship_types', [text('name', true), text('inverse_name', true)]),
      collection('concept_relationships', [rel('from_concept', 'concepts'), rel('to_concept', 'concepts'), rel('relation_type', 'relationship_types'), bool('is_directed')], ['CREATE UNIQUE INDEX idx_relationship_tuple ON {{name}} (from_concept, relation_type, to_concept)']),
    ],
  },
  {
    id: '004',
    description: 'file_metadata',
    collections: [
      collection('file_metadata', [text('storage_provider', true), text('storage_key', true), text('filename', true), text('mime_type', true), number('size'), text('checksum'), text('access_classification', true), text('owner_public_id', true), date('created_at')], ['CREATE UNIQUE INDEX idx_storage_key ON {{name}} (storage_provider, storage_key)']),
    ],
  },
  {
    id: '005',
    description: 'research integrity collections',
    collections: [
      collection('research_claims', [text('statement', true), text('verification_status', true), rel('source', 'sources')]),
      collection('research_interpretations', [text('statement', true), rel('claim', 'research_claims')]),
      collection('research_hypotheses', [text('statement', true), text('status', true)]),
      collection('research_conclusions', [text('statement', true), rel('project', 'research_projects')]),
      collection('research_revisions', [rel('record', 'research_claims'), number('revision'), text('previous_state', true), text('new_state', true), text('rationale', true), text('actor_public_id', true), date('created_at')]),
    ],
  },
  {
    id: '006',
    description: 'document_revisions',
    collections: [
      collection('document_revisions', [rel('document', 'knowledge_documents'), number('version'), text('previous_state', true), text('new_state', true), text('rationale', true), text('actor_public_id', true), date('created_at')]),
    ],
  },
  {
    id: '007',
    description: 'research_groups',
    collections: [
      collection('research_groups', [text('name', true), text('description'), rel('owner', 'member_profiles')]),
    ],
  },
  {
    id: '008',
    description: 'moderation reports and actions',
    collections: [
      collection('moderation_reports', [rel('target', 'concepts'), rel('reporter', 'member_profiles'), text('reason', true), text('detail', true), text('status', true)]),
      collection('moderation_actions', [rel('report', 'moderation_reports'), rel('moderator', 'member_profiles'), text('action', true), text('note', true)]),
    ],
  },
  {
    id: '009',
    description: 'proposal types and typed proposals',
    collections: [
      collection('proposal_types', [text('name', true), bool('is_canonical')], ['CREATE UNIQUE INDEX idx_proposal_type_name ON {{name}} (name)']),
      collection('contribution_proposals', [text('proposal_type', true), text('title', true), text('status', true), rel('proposer', 'member_profiles')]),
    ],
  },
  {
    id: '010',
    description: 'application auth collections',
    collections: [
      collection('auth_users', [text('email', true), text('status', true)], ['CREATE UNIQUE INDEX idx_auth_email ON {{name}} (email)']),
      collection('auth_sessions', [rel('user', 'auth_users'), text('token_hash', true), date('expires_at')]),
      collection('auth_accounts', [rel('user', 'auth_users'), text('provider', true), text('provider_account_id', true)], ['CREATE UNIQUE INDEX idx_auth_account ON {{name}} (provider, provider_account_id)']),
      collection('auth_verifications', [text('email', true), text('token_hash', true), date('expires_at')]),
    ],
  },
  {
    id: '011',
    description: 'RBAC collections',
    collections: [
      collection('member_profiles', [text('display_name', true), rel('user', 'auth_users')]),
      collection('user_roles', [rel('member', 'member_profiles'), text('role', true)], ['CREATE UNIQUE INDEX idx_user_role ON {{name}} (member, role)']),
      collection('roles', [text('name', true)]),
      collection('permissions', [text('name', true)]),
      collection('role_permissions', [rel('role', 'roles'), rel('permission', 'permissions')]),
    ],
  },
  {
    id: '012',
    description: 'core content collections',
    collections: [
      collection('concept_translations', [rel('concept', 'concepts'), text('label', true), text('definition')]),
      collection('entities', [text('name', true)]),
      collection('entity_translations', [rel('entity', 'entities'), text('label', true)]),
      collection('concept_aliases', [rel('concept', 'concepts'), text('alias', true)]),
      collection('knowledge_documents', [text('title', true), text('body')]),
      collection('document_translations', [rel('document', 'knowledge_documents'), text('body', true)]),
      collection('sources', [text('title', true), text('kind', true), text('locator', true), date('published_at'), date('retrieved_at'), text('status', true)]),
      collection('citations', [rel('source', 'sources'), text('locator', true)]),
      collection('document_concepts', [rel('document', 'knowledge_documents'), rel('concept', 'concepts')]),
      collection('concept_sources', [rel('concept', 'concepts'), rel('source', 'sources')]),
      collection('audit_events', [text('event_type', true), json('payload'), date('occurred_at')]),
    ],
  },
  {
    id: '013',
    description: 'social and community collections',
    collections: [
      collection('research_projects', [text('title', true), text('description')]),
      collection('research_translations', [rel('project', 'research_projects'), text('title', true)]),
      collection('research_questions', [rel('project', 'research_projects'), text('question', true)]),
      collection('research_evidence', [rel('project', 'research_projects'), rel('source', 'sources')]),
      collection('collections', [text('title', true)]),
      collection('collection_items', [rel('collection', 'collections'), text('target_public_id', true)]),
      collection('discussions', [rel('target', 'concepts'), text('title', true)]),
      collection('discussion_comments', [rel('discussion', 'discussions'), text('body', true), rel('author', 'member_profiles')]),
      collection('contribution_reviews', [rel('proposal', 'contribution_proposals'), rel('reviewer', 'member_profiles'), text('decision', true)]),
    ],
  },
  {
    id: '014',
    description: 'editorial collections',
    collections: [
      collection('editorial_documents', [text('title', true), text('status', true), number('current_version')]),
      collection('editorial_revisions', [rel('document', 'editorial_documents'), number('version'), text('body', true), rel('editor', 'member_profiles')]),
    ],
  },
];

export const expectedBaseCollections = [
  'auth_users', 'auth_sessions', 'auth_accounts', 'auth_verifications', 'member_profiles', 'roles', 'permissions',
  'role_permissions', 'user_roles', 'concepts', 'concept_translations', 'entities', 'entity_translations',
  'relationship_types', 'concept_relationships', 'concept_revisions', 'concept_aliases', 'knowledge_documents',
  'document_translations', 'sources', 'citations', 'document_concepts', 'concept_sources', 'research_projects',
  'research_translations', 'research_questions', 'research_evidence', 'collections', 'collection_items',
  'discussions', 'discussion_comments', 'contribution_proposals', 'contribution_reviews', 'audit_events',
] as const;

export const expectedExtendedCollections = [
  'ontologies', 'taxonomies', 'classifications', 'file_metadata', 'research_claims', 'research_interpretations',
  'research_hypotheses', 'research_conclusions', 'research_revisions', 'document_revisions', 'research_groups',
  'moderation_reports', 'moderation_actions', 'proposal_types',
] as const;
