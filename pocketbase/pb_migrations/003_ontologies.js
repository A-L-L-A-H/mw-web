migrate((app) => {
  // Ontologies collection
  const ontologies = new Collection({
    name: "ontologies",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "title", type: "text", required: true, min: 1, max: 200 },
      { name: "description", type: "editor", required: false, maxSize: 5242880, convertURLs: true },
      { name: "status", type: "select", required: true, values: ["draft", "published", "archived"], maxSelect: 1 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_ontologies_public_id ON ontologies (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(ontologies);

  // Taxonomies collection
  const taxonomies = new Collection({
    name: "taxonomies",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "name", type: "text", required: true, min: 1, max: 100 },
      { name: "description", type: "editor", required: false, maxSize: 5242880, convertURLs: true },
      { name: "status", type: "select", required: true, values: ["draft", "published", "archived"], maxSelect: 1 },
      { name: "ontology", type: "relation", required: true, collectionId: ontologies.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "sort_order", type: "number", required: false, min: 0, onlyInt: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_taxonomies_public_id ON taxonomies (public_id)",
      "CREATE INDEX idx_taxonomies_ontology ON taxonomies (ontology)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(taxonomies);
  taxonomies.fields.add(new RelationField({
    name: "parent",
    required: false,
    collectionId: taxonomies.id,
    cascadeDelete: false,
    minSelect: 0,
    maxSelect: 1,
  }));
  app.save(taxonomies);

  // Classifications collection
  const concepts = app.findCollectionByNameOrId("concepts");
  const classifications = new Collection({
    name: "classifications",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "concept", type: "relation", required: true, collectionId: concepts.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "taxonomy", type: "relation", required: true, collectionId: taxonomies.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "kind", type: "select", required: true, values: ["primary", "secondary"], maxSelect: 1 },
      { name: "status", type: "select", required: true, values: ["draft", "published", "archived"], maxSelect: 1 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_classifications_public_id ON classifications (public_id)",
      "CREATE UNIQUE INDEX idx_classifications_concept_taxonomy ON classifications (concept, taxonomy)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(classifications);

  // Relationship types
  const relationshipTypes = new Collection({
    name: "relationship_types",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "name", type: "text", required: true, min: 1, max: 100 },
      { name: "inverse_name", type: "text", required: true, min: 1, max: 100 },
      { name: "status", type: "select", required: true, values: ["draft", "published", "archived"], maxSelect: 1 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_relationship_types_public_id ON relationship_types (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(relationshipTypes);

  // Concept relationships
  const conceptRelationships = new Collection({
    name: "concept_relationships",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "from_concept", type: "relation", required: true, collectionId: concepts.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "to_concept", type: "relation", required: true, collectionId: concepts.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "relation_type", type: "relation", required: true, collectionId: relationshipTypes.id, cascadeDelete: false, minSelect: 1, maxSelect: 1 },
      { name: "is_directed", type: "bool", required: true },
      { name: "status", type: "select", required: true, values: ["draft", "published", "archived"], maxSelect: 1 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_concept_relationships_public_id ON concept_relationships (public_id)",
      "CREATE UNIQUE INDEX idx_concept_relationships_from_to_type ON concept_relationships (from_concept, to_concept, relation_type)",
      "CREATE INDEX idx_concept_relationships_from ON concept_relationships (from_concept)",
      "CREATE INDEX idx_concept_relationships_to ON concept_relationships (to_concept)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(conceptRelationships);
}, (app) => {
  const collections = ["concept_relationships", "relationship_types", "classifications", "taxonomies", "ontologies"];
  for (const name of collections) {
    const coll = app.findCollectionByNameOrId(name);
    if (coll) app.delete(coll);
  }
});