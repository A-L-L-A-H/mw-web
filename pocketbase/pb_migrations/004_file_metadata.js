migrate((app) => {
  const fileMetadata = new Collection({
    name: "file_metadata",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "storage_provider", type: "select", required: true, values: ["local", "pocketbase"], maxSelect: 1 },
      { name: "storage_key", type: "text", required: true, min: 1, max: 500 },
      { name: "filename", type: "text", required: true, min: 1, max: 255 },
      { name: "mime_type", type: "text", required: true, min: 1, max: 100 },
      { name: "size", type: "number", required: true, min: 0, onlyInt: true },
      { name: "checksum", type: "text", required: false },
      { name: "access_classification", type: "select", required: true, values: ["public", "member", "private"], maxSelect: 1 },
      { name: "owner_public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "created_at", type: "date", required: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_file_metadata_public_id ON file_metadata (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(fileMetadata);
}, (app) => {
  const coll = app.findCollectionByNameOrId("file_metadata");
  if (coll) app.delete(coll);
});