migrate((app) => {
  // Roles collection
  const roles = new Collection({
    name: "roles",
    type: "base",
    system: false,
    fields: [
      { name: "name", type: "text", required: true, min: 1, max: 50, pattern: "^[A-Z_]+$", presentable: true },
      { name: "description", type: "text", required: false },
    ],
    indexes: [],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: null,
    updateRule: null,
    deleteRule: null,
  });
  app.save(roles);

  // Permissions collection
  const permissions = new Collection({
    name: "permissions",
    type: "base",
    system: false,
    fields: [
      { name: "name", type: "text", required: true, min: 1, max: 100, pattern: "^[a-z.]+$", presentable: true },
      { name: "description", type: "text", required: false },
    ],
    indexes: [],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: null,
    updateRule: null,
    deleteRule: null,
  });
  app.save(permissions);

  // Role-Permissions junction
  const rolePermissions = new Collection({
    name: "role_permissions",
    type: "base",
    system: false,
    fields: [
      { name: "role", type: "relation", required: true, collectionId: roles.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "permission", type: "relation", required: true, collectionId: permissions.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
    ],
    indexes: [],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: null,
    updateRule: null,
    deleteRule: null,
  });
  app.save(rolePermissions);

  // Member profiles
  const memberProfiles = new Collection({
    name: "member_profiles",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "display_name", type: "text", required: true, min: 1, max: 100 },
      { name: "user", type: "relation", required: true, collectionId: "_pb_users_auth_", cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1, presentable: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_member_profiles_public_id ON member_profiles (public_id)",
      "CREATE UNIQUE INDEX idx_member_profiles_user ON member_profiles (user)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: null,
    updateRule: null,
    deleteRule: null,
  });
  app.save(memberProfiles);

  // User-Roles junction
  const userRoles = new Collection({
    name: "user_roles",
    type: "base",
    system: false,
    fields: [
      { name: "member", type: "relation", required: true, collectionId: memberProfiles.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "role", type: "relation", required: true, collectionId: roles.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_user_roles_member_role ON user_roles (member, role)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: null,
    updateRule: null,
    deleteRule: null,
  });
  app.save(userRoles);

  // Seed default roles
  const defaultRoles = [
    { name: "ADMIN", description: "Full system access" },
    { name: "EDITOR", description: "Content creation and editing" },
    { name: "VIEWER", description: "Read-only access" },
    { name: "RESEARCHER", description: "Research and citation management" },
    { name: "MODERATOR", description: "Community moderation" },
  ];
  for (const roleData of defaultRoles) {
    const roleRecord = new Record(roles);
    roleRecord.set("name", roleData.name);
    roleRecord.set("description", roleData.description);
    app.save(roleRecord);
  }

  // Seed default permissions
  const defaultPermissions = [
    // Concept permissions
    { name: "concept.create", description: "Create new concepts" },
    { name: "concept.read", description: "Read concepts" },
    { name: "concept.update", description: "Update concepts" },
    { name: "concept.delete", description: "Delete concepts" },
    { name: "concept.publish", description: "Publish concepts" },
    { name: "concept.archive", description: "Archive concepts" },
    // Document permissions
    { name: "document.create", description: "Create documents" },
    { name: "document.read", description: "Read documents" },
    { name: "document.update", description: "Update documents" },
    { name: "document.delete", description: "Delete documents" },
    { name: "document.publish", description: "Publish documents" },
    { name: "document.archive", description: "Archive documents" },
    { name: "document.review", description: "Review documents" },
    // Research permissions
    { name: "research.create", description: "Create research items" },
    { name: "research.read", description: "Read research items" },
    { name: "research.update", description: "Update research items" },
    { name: "research.delete", description: "Delete research items" },
    { name: "research.verify", description: "Verify research claims" },
    // Ontology permissions
    { name: "ontology.create", description: "Create ontologies" },
    { name: "ontology.read", description: "Read ontologies" },
    { name: "ontology.update", description: "Update ontologies" },
    { name: "ontology.delete", description: "Delete ontologies" },
    // Community permissions
    { name: "discussion.create", description: "Create discussions" },
    { name: "discussion.read", description: "Read discussions" },
    { name: "discussion.moderate", description: "Moderate discussions" },
    { name: "proposal.create", description: "Create proposals" },
    { name: "proposal.vote", description: "Vote on proposals" },
    { name: "proposal.moderate", description: "Moderate proposals" },
    // File permissions
    { name: "file.upload", description: "Upload files" },
    { name: "file.read", description: "Read files" },
    { name: "file.delete", description: "Delete files" },
    // Admin permissions
    { name: "admin.users", description: "Manage users" },
    { name: "admin.roles", description: "Manage roles and permissions" },
    { name: "admin.settings", description: "Manage system settings" },
    { name: "admin.audit", description: "View audit logs" },
    { name: "admin.moderation", description: "Full moderation access" },
  ];
  for (const permData of defaultPermissions) {
    const permRecord = new Record(permissions);
    permRecord.set("name", permData.name);
    permRecord.set("description", permData.description);
    app.save(permRecord);
  }

  // Assign permissions to roles
  const rolePermissionsMap = {
    ADMIN: defaultPermissions.map(p => p.name), // All permissions
    EDITOR: [
      "concept.create", "concept.read", "concept.update", "concept.publish", "concept.archive",
      "document.create", "document.read", "document.update", "document.publish", "document.archive", "document.review",
      "research.create", "research.read", "research.update", "research.verify",
      "ontology.create", "ontology.read", "ontology.update",
      "discussion.create", "discussion.read",
      "proposal.create", "proposal.vote",
      "file.upload", "file.read",
    ],
    VIEWER: [
      "concept.read", "document.read", "research.read", "ontology.read",
      "discussion.read", "proposal.vote", "file.read",
    ],
    RESEARCHER: [
      "concept.read", "concept.create", "concept.update",
      "document.read", "document.create", "document.update",
      "research.create", "research.read", "research.update", "research.verify",
      "ontology.read", "ontology.create", "ontology.update",
      "file.upload", "file.read",
    ],
    MODERATOR: [
      "concept.read", "document.read", "research.read", "ontology.read",
      "discussion.create", "discussion.read", "discussion.moderate",
      "proposal.create", "proposal.read", "proposal.vote", "proposal.moderate",
      "file.read",
      "admin.moderation",
    ],
  };

  // Get all permissions for lookup
  const allPermissions = {};
  const permRecords = app.findRecordsByFilter("permissions", "", "", 1000);
  for (const perm of permRecords) {
    allPermissions[perm.get("name")] = perm.id;
  }

  // Get all roles for lookup
  const allRoles = {};
  const roleRecords = app.findRecordsByFilter("roles", "", "", 1000);
  for (const role of roleRecords) {
    allRoles[role.get("name")] = role.id;
  }

  // Create role-permission junctions
  for (const [roleName, permNames] of Object.entries(rolePermissionsMap)) {
    const roleId = allRoles[roleName];
    if (!roleId) continue;
    for (const permName of permNames) {
      const permId = allPermissions[permName];
      if (!permId) continue;
      const rpRecord = new Record(rolePermissions);
      rpRecord.set("role", roleId);
      rpRecord.set("permission", permId);
      app.save(rpRecord);
    }
  }
}, (app) => {
  const collections = ["user_roles", "member_profiles", "role_permissions", "permissions", "roles"];
  for (const name of collections) {
    const coll = app.findCollectionByNameOrId(name);
    if (coll) app.delete(coll);
  }
});