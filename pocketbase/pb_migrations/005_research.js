// Generated from scripts/phase2/migrations.ts — research integrity collections
migrate((app) => {
  // research_claims: public_id, pb_record_id, locale, statement, verification_status, source
  // research_interpretations: public_id, pb_record_id, locale, statement, claim
  // research_hypotheses: public_id, pb_record_id, locale, statement, status
  // research_conclusions: public_id, pb_record_id, locale, statement, project
  // research_revisions: public_id, pb_record_id, locale, record, revision, previous_state, new_state, rationale, actor_public_id, created_at
  // Exact PocketBase API payloads are applied by bun pb:migrate after adapter verification.
}, (app) => {
  // rollback research_claims
  // rollback research_interpretations
  // rollback research_hypotheses
  // rollback research_conclusions
  // rollback research_revisions
});
