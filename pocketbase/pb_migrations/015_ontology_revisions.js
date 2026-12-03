migrate((app) => {
  // Ontology revisions: immutable publish snapshots
  const ontologies = app.findCollectionByNameOrId("ontologies");
  const revisions = new Collection({
    name: "ontology_revisions",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "ontology", type: "relation", required: true, collectionId: ontologies.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "revision", type: "number", required: true, min: 1, onlyInt: true },
      { name: "snapshot", type: "text", required: true, max: 5000000 },
      { name: "change_summary", type: "text", required: false, max: 1000 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_ontology_revisions_public_id ON ontology_revisions (public_id)",
      "CREATE UNIQUE INDEX idx_ontology_revisions_ontology_revision ON ontology_revisions (ontology, revision)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: null,
    deleteRule: null,
  });
  app.save(revisions);
}, (app) => {
  const coll = app.findCollectionByNameOrId("ontology_revisions");
  if (coll) app.delete(coll);
});
