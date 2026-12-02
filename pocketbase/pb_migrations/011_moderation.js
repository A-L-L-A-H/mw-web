migrate((app) => {
  const memberProfiles = app.findCollectionByNameOrId("member_profiles");
  const moderationActions = new Collection({
    name: "moderation_actions",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "target_type", type: "select", required: true, values: ["discussion", "post", "proposal", "member", "concept", "document"], maxSelect: 1 },
      { name: "target_public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "action", type: "select", required: true, values: ["warn", "edit", "delete", "suspend", "ban", "lock", "pin", "archive"], maxSelect: 1 },
      { name: "reason", type: "text", required: true, min: 1, max: 500 },
      { name: "moderator", type: "relation", required: true, collectionId: memberProfiles.id, cascadeDelete: false, minSelect: 1, maxSelect: 1 },
      { name: "created_at", type: "date", required: true },
      { name: "expires_at", type: "date", required: false },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_moderation_actions_public_id ON moderation_actions (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(moderationActions);
}, (app) => {
  const coll = app.findCollectionByNameOrId("moderation_actions");
  if (coll) app.delete(coll);
});