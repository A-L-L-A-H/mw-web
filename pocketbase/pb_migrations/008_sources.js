migrate((app) => {
  const sources = new Collection({
    name: "sources",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "type", type: "select", required: true, values: ["quran", "hadith", "tafsir", "scholar", "book", "article", "website", "other"], maxSelect: 1 },
      { name: "title", type: "text", required: true, min: 1, max: 300 },
      { name: "author", type: "text", required: false },
      { name: "reference", type: "text", required: false },
      { name: "url", type: "url", required: false, exceptDomains: [], onlyDomains: [] },
      { name: "verification_status", type: "select", required: true, values: ["verified", "unverified", "disputed"], maxSelect: 1 },
      { name: "metadata", type: "json", required: false, maxSize: 1048576 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_sources_public_id ON sources (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(sources);
}, (app) => {
  const coll = app.findCollectionByNameOrId("sources");
  if (coll) app.delete(coll);
});