/// <reference path="../pb_data/types.d.ts" />

// PocketBase JS hook: run pending scheduled publishing records once per minute.
// The plan document names `scheduled_publications.publish_at`; the shipped
// migration 013 uses `scheduled_publishing.scheduled_at`, which is the real
// collection and field this hook reads.

const SCHEDULE_COLLECTION = 'scheduled_publishing';
const AUDIT_COLLECTION = 'audit_log';
const DOCUMENT_COLLECTION = 'knowledge_documents';

function newPublicId() {
  // Stable ULID shape used by the domain's PublicId brand (26 Crockford chars).
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  let value = '';
  for (let i = 0; i < 26; i += 1) value += alphabet[Math.floor(Math.random() * alphabet.length)];
  return value;
}

function resolveDocument(app, record) {
  if (record.get('target_type') !== 'document') {
    throw new Error(`unsupported target_type "${record.get('target_type')}"`);
  }
  const targetPublicId = String(record.get('target_public_id') ?? '');
  const documents = app.findRecordsByFilter(DOCUMENT_COLLECTION, `public_id = "${targetPublicId}"`, '', 1, 0);
  const doc = documents[0];
  if (!doc) throw new Error(`document not found: ${targetPublicId}`);
  return doc;
}

function audit(app, record, eventType, payload) {
  const entry = new Record({
    public_id: newPublicId(),
    locale: String(record.get('locale') || 'en'),
    event_type: eventType,
    actor_public_id: String(record.get('created_by') || 'system'),
    target_type: String(record.get('target_type') || ''),
    target_public_id: String(record.get('target_public_id') || ''),
    payload: JSON.stringify(payload),
    created_at: new Date().toISOString(),
  }, AUDIT_COLLECTION);
  app.save(entry);
}

function executeAction(app, doc, action) {
  const status = String(doc.get('status') ?? 'draft');
  if (action === 'publish') {
    if (status !== 'review' && status !== 'draft') throw new Error(`cannot publish from ${status}`);
    doc.set('status', 'published');
    doc.set('published_at', new Date().toISOString());
  } else if (action === 'unpublish') {
    if (status !== 'published') throw new Error(`cannot unpublish from ${status}`);
    doc.set('status', 'draft');
    doc.set('published_at', null);
  } else if (action === 'archive') {
    if (status === 'archived') throw new Error('document already archived');
    doc.set('status', 'archived');
  } else {
    throw new Error(`unsupported action "${action}"`);
  }
  app.save(doc);
}

function runScheduledPublishing(app) {
  const now = new Date().toISOString();
  const pending = app.findRecordsByFilter(
    SCHEDULE_COLLECTION,
    'status = "pending" && scheduled_at <= "' + now + '"',
    'scheduled_at',
    100,
    0,
  );

  for (const record of pending) {
    try {
      const doc = resolveDocument(app, record);
      const action = String(record.get('action'));
      executeAction(app, doc, action);
      record.set('status', 'executed');
      record.set('executed_at', new Date().toISOString());
      record.set('error_message', '');
      app.save(record);
      audit(app, record, `scheduled.${action}`, { ok: true, scheduledPublicId: record.get('public_id') });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      record.set('status', 'failed');
      record.set('error_message', message.slice(0, 500));
      app.save(record);
      audit(app, record, 'scheduled.failed', { ok: false, error: message });
    }
  }
}

cronAdd('scheduled-publishing', '* * * * *', () => {
  runScheduledPublishing($app);
});
