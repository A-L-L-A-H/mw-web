migrate((app) => {
  // Concepts collection
  const concepts = new Collection({
    name: "concepts",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "slug", type: "text", required: true, min: 1, max: 100, pattern: "^[a-z0-9-]+$" },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "status", type: "select", required: true, values: ["draft", "published", "archived"], maxSelect: 1 },
      { name: "labels", type: "json", required: true, maxSize: 1048576 },
      { name: "summary", type: "json", required: false, maxSize: 1048576 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_concepts_public_id ON concepts (public_id)",
      "CREATE UNIQUE INDEX idx_concepts_slug_locale ON concepts (slug, locale)",
    ],
    listRule: "",
    viewRule: "",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(concepts);

  // Concept revisions
  const conceptRevisions = new Collection({
    name: "concept_revisions",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "concept", type: "relation", required: true, collectionId: concepts.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "version", type: "number", required: true, min: 1, onlyInt: true },
      { name: "change_note", type: "text", required: false },
      { name: "actor_public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "created_at", type: "date", required: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_concept_revisions_public_id ON concept_revisions (public_id)",
      "CREATE UNIQUE INDEX idx_concept_revisions_concept_version ON concept_revisions (concept, version)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: null,
    deleteRule: null,
  });
  app.save(conceptRevisions);
}, (app) => {
  const collections = ["concept_revisions", "concepts"];
  for (const name of collections) {
    const coll = app.findCollectionByNameOrId(name);
    if (coll) app.delete(coll);
  }
});