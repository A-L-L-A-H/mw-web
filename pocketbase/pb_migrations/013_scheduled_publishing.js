migrate((app) => {
  const scheduledPublishing = new Collection({
    name: "scheduled_publishing",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "target_type", type: "select", required: true, values: ["concept", "document", "research"], maxSelect: 1 },
      { name: "target_public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "action", type: "select", required: true, values: ["publish", "unpublish", "archive"], maxSelect: 1 },
      { name: "scheduled_at", type: "date", required: true },
      { name: "status", type: "select", required: true, values: ["pending", "executed", "failed", "cancelled"], maxSelect: 1 },
      { name: "created_by", type: "text", required: true, min: 1, max: 100 },
      { name: "executed_at", type: "date", required: false },
      { name: "error_message", type: "text", required: false },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_scheduled_publishing_public_id ON scheduled_publishing (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(scheduledPublishing);
}, (app) => {
  const coll = app.findCollectionByNameOrId("scheduled_publishing");
  if (coll) app.delete(coll);
});