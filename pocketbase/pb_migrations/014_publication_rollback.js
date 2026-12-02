migrate((app) => {
  const publicationRollback = new Collection({
    name: "publication_rollback",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "target_type", type: "select", required: true, values: ["concept", "document", "research"], maxSelect: 1 },
      { name: "target_public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "rollback_to_version", type: "number", required: true, min: 1, onlyInt: true },
      { name: "reason", type: "text", required: true, min: 1, max: 500 },
      { name: "initiated_by", type: "text", required: true, min: 1, max: 100 },
      { name: "status", type: "select", required: true, values: ["pending", "executed", "failed", "cancelled"], maxSelect: 1 },
      { name: "created_at", type: "date", required: true },
      { name: "executed_at", type: "date", required: false },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_publication_rollback_public_id ON publication_rollback (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(publicationRollback);
}, (app) => {
  const coll = app.findCollectionByNameOrId("publication_rollback");
  if (coll) app.delete(coll);
});