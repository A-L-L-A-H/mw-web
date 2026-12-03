migrate((app) => {
  const knowledgeDocuments = new Collection({
    name: "knowledge_documents",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "title", type: "text", required: true, min: 1, max: 300 },
      { name: "slug", type: "text", required: true, min: 1, max: 200, pattern: "^[a-z0-9-]+$" },
      { name: "content", type: "editor", required: true, maxSize: 5242880, convertURLs: true },
      { name: "format", type: "select", required: true, values: ["markdown", "html", "plain"], maxSelect: 1 },
      { name: "status", type: "select", required: true, values: ["draft", "review", "published", "archived"], maxSelect: 1 },
      { name: "author_public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "published_at", type: "date", required: false },
      { name: "tags", type: "json", required: false, maxSize: 1048576 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_knowledge_documents_public_id ON knowledge_documents (public_id)",
      "CREATE UNIQUE INDEX idx_knowledge_documents_slug_locale ON knowledge_documents (slug, locale)",
    ],
    listRule: "",
    viewRule: "",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(knowledgeDocuments);
}, (app) => {
  const coll = app.findCollectionByNameOrId("knowledge_documents");
  if (coll) app.delete(coll);
});