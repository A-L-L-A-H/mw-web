migrate((app) => {
  // The live database applied an earlier revision of 001/003 before those
  // migrations were rewritten. Sync the drifted collection schemas here.

  const hasIndex = (collection, name) => (collection.indexes ?? []).some((index) => index.includes(name + " ON"));

  // member_profiles: locale
  const memberProfiles = app.findCollectionByNameOrId("member_profiles");
  if (!memberProfiles.fields.getByName("locale")) {
    memberProfiles.fields.add(new SelectField({ name: "locale", required: true, values: ["id", "en", "ar"], maxSelect: 1, presentable: true }));
    app.save(memberProfiles);
  }

  // ontologies: status
  const ontologies = app.findCollectionByNameOrId("ontologies");
  if (!ontologies.fields.getByName("status")) {
    ontologies.fields.add(new SelectField({ name: "status", required: true, values: ["draft", "published", "archived"], maxSelect: 1 }));
    app.save(ontologies);
  }

  // taxonomies: description, status, parent, sort_order + lookup indexes
  const taxonomies = app.findCollectionByNameOrId("taxonomies");
  if (!taxonomies.fields.getByName("description")) {
    taxonomies.fields.add(new EditorField({ name: "description", required: false, maxSize: 5242880, convertURLs: true }));
  }
  if (!taxonomies.fields.getByName("status")) {
    taxonomies.fields.add(new SelectField({ name: "status", required: true, values: ["draft", "published", "archived"], maxSelect: 1 }));
  }
  if (!taxonomies.fields.getByName("parent")) {
    taxonomies.fields.add(new RelationField({ name: "parent", required: false, collectionId: taxonomies.id, cascadeDelete: false, minSelect: 0, maxSelect: 1 }));
  }
  if (!taxonomies.fields.getByName("sort_order")) {
    taxonomies.fields.add(new NumberField({ name: "sort_order", required: false, min: 0, onlyInt: true }));
  }
  if (!hasIndex(taxonomies, "idx_taxonomies_ontology")) {
    taxonomies.indexes = [...(taxonomies.indexes ?? []), "CREATE INDEX idx_taxonomies_ontology ON taxonomies (ontology)"];
  }
  if (!hasIndex(taxonomies, "idx_taxonomies_parent")) {
    taxonomies.indexes = [...(taxonomies.indexes ?? []), "CREATE INDEX idx_taxonomies_parent ON taxonomies (parent)"];
  }
  app.save(taxonomies);

  // classifications: status
  const classifications = app.findCollectionByNameOrId("classifications");
  if (!classifications.fields.getByName("status")) {
    classifications.fields.add(new SelectField({ name: "status", required: true, values: ["draft", "published", "archived"], maxSelect: 1 }));
    app.save(classifications);
  }

  // relationship_types: status
  const relationshipTypes = app.findCollectionByNameOrId("relationship_types");
  if (!relationshipTypes.fields.getByName("status")) {
    relationshipTypes.fields.add(new SelectField({ name: "status", required: true, values: ["draft", "published", "archived"], maxSelect: 1 }));
    app.save(relationshipTypes);
  }

  // concept_relationships: status + lookup indexes
  const conceptRelationships = app.findCollectionByNameOrId("concept_relationships");
  if (!conceptRelationships.fields.getByName("status")) {
    conceptRelationships.fields.add(new SelectField({ name: "status", required: true, values: ["draft", "published", "archived"], maxSelect: 1 }));
  }
  if (!hasIndex(conceptRelationships, "idx_concept_relationships_from")) {
    conceptRelationships.indexes = [...(conceptRelationships.indexes ?? []), "CREATE INDEX idx_concept_relationships_from ON concept_relationships (from_concept)"];
  }
  if (!hasIndex(conceptRelationships, "idx_concept_relationships_to")) {
    conceptRelationships.indexes = [...(conceptRelationships.indexes ?? []), "CREATE INDEX idx_concept_relationships_to ON concept_relationships (to_concept)"];
  }
  app.save(conceptRelationships);
}, (app) => {
  const removeFields = (collectionName, names) => {
    const collection = app.findCollectionByNameOrId(collectionName);
    if (!collection) return;
    for (const name of names) {
      if (collection.fields.getByName(name)) collection.fields.removeByName(name);
    }
    app.save(collection);
  };
  const dropIndex = (collectionName, name) => {
    const collection = app.findCollectionByNameOrId(collectionName);
    if (!collection) return;
    collection.indexes = (collection.indexes ?? []).filter((index) => !index.includes(name + " ON"));
    app.save(collection);
  };

  dropIndex("concept_relationships", "idx_concept_relationships_from");
  dropIndex("concept_relationships", "idx_concept_relationships_to");
  removeFields("concept_relationships", ["status"]);
  removeFields("relationship_types", ["status"]);
  removeFields("classifications", ["status"]);
  dropIndex("taxonomies", "idx_taxonomies_ontology");
  dropIndex("taxonomies", "idx_taxonomies_parent");
  removeFields("taxonomies", ["description", "status", "parent", "sort_order"]);
  removeFields("ontologies", ["status"]);
  removeFields("member_profiles", ["locale"]);
});
