migrate((app) => {
  const auditLog = new Collection({
    name: "audit_log",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "event_type", type: "text", required: true, min: 1, max: 100 },
      { name: "actor_public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "target_type", type: "text", required: false },
      { name: "target_public_id", type: "text", required: false },
      { name: "payload", type: "json", required: false, maxSize: 1048576 },
      { name: "ip_address", type: "text", required: false },
      { name: "user_agent", type: "text", required: false },
      { name: "created_at", type: "date", required: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_audit_log_public_id ON audit_log (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: null,
    deleteRule: null,
  });
  app.save(auditLog);
}, (app) => {
  const coll = app.findCollectionByNameOrId("audit_log");
  if (coll) app.delete(coll);
});