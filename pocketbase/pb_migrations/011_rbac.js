// Generated from scripts/phase2/migrations.ts — RBAC collections
migrate((app) => {
  // member_profiles: public_id, pb_record_id, locale, display_name, user
  // user_roles: public_id, pb_record_id, locale, member, role
  // roles: public_id, pb_record_id, locale, name
  // permissions: public_id, pb_record_id, locale, name
  // role_permissions: public_id, pb_record_id, locale, role, permission
  // Exact PocketBase API payloads are applied by bun pb:migrate after adapter verification.
}, (app) => {
  // rollback member_profiles
  // rollback user_roles
  // rollback roles
  // rollback permissions
  // rollback role_permissions
});
