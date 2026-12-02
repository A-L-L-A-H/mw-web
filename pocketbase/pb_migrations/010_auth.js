// Generated from scripts/phase2/migrations.ts — application auth collections
migrate((app) => {
  // auth_users: public_id, pb_record_id, locale, email, status
  // auth_sessions: public_id, pb_record_id, locale, user, token_hash, expires_at
  // auth_accounts: public_id, pb_record_id, locale, user, provider, provider_account_id
  // auth_verifications: public_id, pb_record_id, locale, email, token_hash, expires_at
  // Exact PocketBase API payloads are applied by bun pb:migrate after adapter verification.
}, (app) => {
  // rollback auth_users
  // rollback auth_sessions
  // rollback auth_accounts
  // rollback auth_verifications
});
