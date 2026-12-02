// Generated from scripts/phase2/migrations.ts — moderation reports and actions
migrate((app) => {
  // moderation_reports: public_id, pb_record_id, locale, target, reporter, reason, detail, status
  // moderation_actions: public_id, pb_record_id, locale, report, moderator, action, note
  // Exact PocketBase API payloads are applied by bun pb:migrate after adapter verification.
}, (app) => {
  // rollback moderation_reports
  // rollback moderation_actions
});
