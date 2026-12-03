export const PERMISSIONS = [
  'ontology.read', 'ontology.create', 'ontology.update', 'ontology.delete',
  'ontology.concept.create', 'ontology.concept.update', 'ontology.concept.publish',
  'ontology.concept.archive', 'ontology.concept.delete', 'ontology.relationship.manage', 'ontology.taxonomy.manage',
  'knowledge.read', 'knowledge.document.create', 'knowledge.document.update', 'knowledge.document.publish',
  'knowledge.document.delete', 'knowledge.document.workflow',
  'knowledge.source.manage', 'knowledge.collection.manage',
  'research.read', 'research.create', 'research.update', 'research.delete', 'research.publish', 'research.evidence.manage',
  'community.discuss', 'community.comment', 'community.contribute', 'community.moderate', 'community.review',
  'governance.proposal.create', 'governance.proposal.review', 'governance.revision.publish',
  'admin.access', 'admin.users.read', 'admin.users.manage', 'admin.roles.manage', 'admin.permissions.manage',
  'admin.settings.manage', 'admin.audit.read', 'admin.locale.manage',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Readonly<Record<string, readonly string[]>> = {
  MEMBER: ['ontology.read', 'knowledge.read', 'research.read', 'community.discuss', 'community.comment', 'community.contribute', 'governance.proposal.create'],
  CONTRIBUTOR: ['ontology.read', 'ontology.concept.create', 'ontology.concept.update', 'knowledge.read', 'knowledge.document.create', 'knowledge.document.update', 'research.create', 'research.update', 'community.contribute'],
  RESEARCHER: ['ontology.read', 'research.read', 'research.create', 'research.update', 'research.publish', 'research.evidence.manage', 'knowledge.source.manage'],
  REVIEWER: ['community.review', 'governance.proposal.review', 'research.read', 'knowledge.read'],
  EDITOR: ['ontology.read', 'knowledge.read', 'research.read', 'ontology.create', 'ontology.update', 'ontology.concept.create', 'ontology.concept.update', 'ontology.concept.publish', 'ontology.concept.archive', 'ontology.concept.delete', 'knowledge.document.create', 'knowledge.document.update', 'knowledge.document.publish', 'knowledge.document.delete', 'knowledge.document.workflow', 'knowledge.collection.manage', 'governance.revision.publish', 'research.delete', 'admin.locale.manage'],
  MODERATOR: ['community.moderate', 'community.review', 'governance.proposal.review'],
  ADMIN: ['admin.access', 'admin.users.read', 'admin.users.manage', 'admin.permissions.manage', 'admin.settings.manage', 'admin.audit.read', 'admin.locale.manage', 'ontology.create', 'ontology.update', 'ontology.delete', 'ontology.taxonomy.manage', 'ontology.concept.delete', 'knowledge.document.delete', 'knowledge.document.workflow', 'research.delete', 'governance.revision.publish'],
  SUPER_ADMIN: ['admin.access', 'admin.users.read', 'admin.users.manage', 'admin.roles.manage', 'admin.permissions.manage', 'admin.settings.manage', 'admin.audit.read', 'admin.locale.manage'],
};
