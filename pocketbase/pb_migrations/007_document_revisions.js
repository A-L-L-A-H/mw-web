migrate((app) => {
  const knowledgeDocuments = app.findCollectionByNameOrId("knowledge_documents");
  const documentRevisions = new Collection({
    name: "document_revisions",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "document", type: "relation", required: true, collectionId: knowledgeDocuments.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "version", type: "number", required: true, min: 1, onlyInt: true },
      { name: "previous_state", type: "json", required: false, maxSize: 1048576 },
      { name: "new_state", type: "json", required: true, maxSize: 1048576 },
      { name: "rationale", type: "text", required: false },
      { name: "actor_public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "created_at", type: "date", required: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_document_revisions_public_id ON document_revisions (public_id)",
      "CREATE UNIQUE INDEX idx_document_revisions_document_version ON document_revisions (document, version)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: null,
    deleteRule: null,
  });
  app.save(documentRevisions);
}, (app) => {
  const coll = app.findCollectionByNameOrId("document_revisions");
  if (coll) app.delete(coll);
});