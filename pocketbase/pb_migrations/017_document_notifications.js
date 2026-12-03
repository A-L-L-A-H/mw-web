migrate((app) => {
  const notifications = new Collection({
    name: "document_notifications",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "document", type: "relation", required: true, collectionId: app.findCollectionByNameOrId("knowledge_documents").id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "recipient_public_id", type: "text", required: false, min: 1, max: 100 },
      { name: "event", type: "select", required: true, values: ["submitted", "approved", "rejected", "scheduled", "published", "archived"], maxSelect: 1 },
      { name: "message", type: "text", required: true, min: 1, max: 500 },
      { name: "actor_public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "read_at", type: "date", required: false },
      { name: "created_at", type: "date", required: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_document_notifications_public_id ON document_notifications (public_id)",
      "CREATE INDEX idx_document_notifications_document ON document_notifications (document)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: null,
    updateRule: null,
    deleteRule: null,
  });
  app.save(notifications);
}, (app) => {
  const coll = app.findCollectionByNameOrId("document_notifications");
  if (coll) app.delete(coll);
});
