// Generated from scripts/phase2/migrations.ts — proposal types and typed proposals
migrate((app) => {
  // proposal_types: public_id, pb_record_id, locale, name, is_canonical
  // contribution_proposals: public_id, pb_record_id, locale, proposal_type, title, status, proposer
  // Exact PocketBase API payloads are applied by bun pb:migrate after adapter verification.
}, (app) => {
  // rollback proposal_types
  // rollback contribution_proposals
});
