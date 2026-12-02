// Generated from scripts/phase2/migrations.ts — concepts and concept_revisions
migrate((app) => {
  // concepts: public_id, pb_record_id, locale, slug, status, labels, summary
  // concept_revisions: public_id, pb_record_id, locale, concept, version, change_note, actor_public_id, created_at
  // Exact PocketBase API payloads are applied by bun pb:migrate after adapter verification.
}, (app) => {
  // rollback concepts
  // rollback concept_revisions
});
