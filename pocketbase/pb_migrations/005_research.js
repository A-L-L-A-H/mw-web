migrate((app) => {
  // Research claims
  const researchClaims = new Collection({
    name: "research_claims",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "statement", type: "editor", required: true, maxSize: 5242880, convertURLs: true },
      { name: "verification_status", type: "select", required: true, values: ["pending", "verified", "refuted", "unverifiable"], maxSelect: 1 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_research_claims_public_id ON research_claims (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(researchClaims);

  // Research interpretations
  const researchInterpretations = new Collection({
    name: "research_interpretations",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "statement", type: "editor", required: true, maxSize: 5242880, convertURLs: true },
      { name: "claim", type: "relation", required: true, collectionId: researchClaims.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_research_interpretations_public_id ON research_interpretations (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(researchInterpretations);

  // Research hypotheses
  const researchHypotheses = new Collection({
    name: "research_hypotheses",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "statement", type: "editor", required: true, maxSize: 5242880, convertURLs: true },
      { name: "status", type: "select", required: true, values: ["proposed", "testing", "supported", "rejected"], maxSelect: 1 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_research_hypotheses_public_id ON research_hypotheses (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(researchHypotheses);

  // Research conclusions
  const researchConclusions = new Collection({
    name: "research_conclusions",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "statement", type: "editor", required: true, maxSize: 5242880, convertURLs: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_research_conclusions_public_id ON research_conclusions (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(researchConclusions);

  // Research revisions
  const researchRevisions = new Collection({
    name: "research_revisions",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "record", type: "text", required: true },
      { name: "revision", type: "number", required: true, min: 1, onlyInt: true },
      { name: "previous_state", type: "json", required: false, maxSize: 1048576 },
      { name: "new_state", type: "json", required: true, maxSize: 1048576 },
      { name: "rationale", type: "text", required: false },
      { name: "actor_public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "created_at", type: "date", required: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_research_revisions_public_id ON research_revisions (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: null,
    deleteRule: null,
  });
  app.save(researchRevisions);
}, (app) => {
  const collections = ["research_revisions", "research_conclusions", "research_hypotheses", "research_interpretations", "research_claims"];
  for (const name of collections) {
    const coll = app.findCollectionByNameOrId(name);
    if (coll) app.delete(coll);
  }
});