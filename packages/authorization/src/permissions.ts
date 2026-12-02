export const PERMISSIONS = [
  'ontology.read', 'ontology.concept.create', 'ontology.concept.update', 'ontology.concept.publish',
  'ontology.concept.archive', 'ontology.relationship.manage', 'ontology.taxonomy.manage',
  'knowledge.read', 'knowledge.document.create', 'knowledge.document.update', 'knowledge.document.publish',
  'knowledge.source.manage', 'knowledge.collection.manage',
  'research.read', 'research.create', 'research.update', 'research.publish', 'research.evidence.manage',
  'community.discuss', 'community.comment', 'community.contribute', 'community.moderate', 'community.review',
  'governance.proposal.create', 'governance.proposal.review', 'governance.revision.publish',
  'admin.access', 'admin.users.read', 'admin.users.manage', 'admin.roles.manage', 'admin.permissions.manage',
  'admin.settings.manage', 'admin.audit.read', 'admin.locale.manage',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Readonly<Record<string, readonly string[]>> = {
  MEMBER: ['ontology.read', 'knowledge.read', 'research.read', 'community.discuss', 'community.comment', 'community.contribute', 'governance.proposal.create'],
  CONTRIBUTOR: ['ontology.concept.create', 'ontology.concept.update', 'knowledge.document.create', 'knowledge.document.update', 'research.create', 'research.update', 'community.contribute'],
  RESEARCHER: ['research.read', 'research.create', 'research.update', 'research.publish', 'research.evidence.manage', 'knowledge.source.manage'],
  REVIEWER: ['community.review', 'governance.proposal.review', 'research.read', 'knowledge.read'],
  EDITOR: ['ontology.concept.publish', 'ontology.concept.archive', 'knowledge.document.publish', 'knowledge.collection.manage', 'governance.revision.publish', 'admin.locale.manage'],
  MODERATOR: ['community.moderate', 'community.review', 'governance.proposal.review'],
  ADMIN: ['admin.access', 'admin.users.read', 'admin.users.manage', 'admin.permissions.manage', 'admin.settings.manage', 'admin.audit.read', 'admin.locale.manage', 'ontology.taxonomy.manage', 'governance.revision.publish'],
  SUPER_ADMIN: ['admin.access', 'admin.users.read', 'admin.users.manage', 'admin.roles.manage', 'admin.permissions.manage', 'admin.settings.manage', 'admin.audit.read', 'admin.locale.manage'],
};
