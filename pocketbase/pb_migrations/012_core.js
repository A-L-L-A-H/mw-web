// Generated from scripts/phase2/migrations.ts — core content collections
migrate((app) => {
  // concept_translations: public_id, pb_record_id, locale, concept, label, definition
  // entities: public_id, pb_record_id, locale, name
  // entity_translations: public_id, pb_record_id, locale, entity, label
  // concept_aliases: public_id, pb_record_id, locale, concept, alias
  // knowledge_documents: public_id, pb_record_id, locale, title, body
  // document_translations: public_id, pb_record_id, locale, document, body
  // sources: public_id, pb_record_id, locale, title, kind, locator, published_at, retrieved_at, status
  // citations: public_id, pb_record_id, locale, source, locator
  // document_concepts: public_id, pb_record_id, locale, document, concept
  // concept_sources: public_id, pb_record_id, locale, concept, source
  // audit_events: public_id, pb_record_id, locale, event_type, payload, occurred_at
  // Exact PocketBase API payloads are applied by bun pb:migrate after adapter verification.
}, (app) => {
  // rollback concept_translations
  // rollback entities
  // rollback entity_translations
  // rollback concept_aliases
  // rollback knowledge_documents
  // rollback document_translations
  // rollback sources
  // rollback citations
  // rollback document_concepts
  // rollback concept_sources
  // rollback audit_events
});
