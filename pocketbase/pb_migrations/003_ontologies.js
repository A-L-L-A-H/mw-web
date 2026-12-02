// Generated from scripts/phase2/migrations.ts — ontologies, taxonomies and classifications
migrate((app) => {
  // ontologies: public_id, pb_record_id, locale, title, description
  // taxonomies: public_id, pb_record_id, locale, name, ontology
  // classifications: public_id, pb_record_id, locale, concept, taxonomy, kind
  // relationship_types: public_id, pb_record_id, locale, name, inverse_name
  // concept_relationships: public_id, pb_record_id, locale, from_concept, to_concept, relation_type, is_directed
  // Exact PocketBase API payloads are applied by bun pb:migrate after adapter verification.
}, (app) => {
  // rollback ontologies
  // rollback taxonomies
  // rollback classifications
  // rollback relationship_types
  // rollback concept_relationships
});
