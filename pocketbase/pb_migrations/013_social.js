// Generated from scripts/phase2/migrations.ts — social and community collections
migrate((app) => {
  // research_projects: public_id, pb_record_id, locale, title, description
  // research_translations: public_id, pb_record_id, locale, project, title
  // research_questions: public_id, pb_record_id, locale, project, question
  // research_evidence: public_id, pb_record_id, locale, project, source
  // collections: public_id, pb_record_id, locale, title
  // collection_items: public_id, pb_record_id, locale, collection, target_public_id
  // discussions: public_id, pb_record_id, locale, target, title
  // discussion_comments: public_id, pb_record_id, locale, discussion, body, author
  // contribution_reviews: public_id, pb_record_id, locale, proposal, reviewer, decision
  // Exact PocketBase API payloads are applied by bun pb:migrate after adapter verification.
}, (app) => {
  // rollback research_projects
  // rollback research_translations
  // rollback research_questions
  // rollback research_evidence
  // rollback collections
  // rollback collection_items
  // rollback discussions
  // rollback discussion_comments
  // rollback contribution_reviews
});
