// Generated from scripts/phase2/migrations.ts — editorial collections
migrate((app) => {
  // editorial_documents: public_id, pb_record_id, locale, title, status, current_version
  // editorial_revisions: public_id, pb_record_id, locale, document, version, body, editor
  // Exact PocketBase API payloads are applied by bun pb:migrate after adapter verification.
}, (app) => {
  // rollback editorial_documents
  // rollback editorial_revisions
});
