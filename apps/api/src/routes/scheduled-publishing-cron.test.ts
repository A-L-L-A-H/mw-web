import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const hookPath = new URL('../../../../pocketbase/pb_hooks/scheduled-publishing.js', import.meta.url);

type StoredRecord = Record<string, unknown> & { id: string };

function createFakeApp(seed: { scheduled_publishing: StoredRecord[]; knowledge_documents: StoredRecord[]; audit_log: StoredRecord[] }) {
  const collections: Record<string, StoredRecord[]> = {
    scheduled_publishing: [...seed.scheduled_publishing],
    knowledge_documents: [...seed.knowledge_documents],
    audit_log: [...seed.audit_log],
  };
  let nextId = 1;
  const app = {
    findRecordsByFilter(collection: string, filter: string) {
      if (collection === 'scheduled_publishing') {
        const match = /status = "pending" && scheduled_at <= "([^"]+)"/.exec(filter);
        if (!match) throw new Error(`unsupported scheduled_publishing filter: ${filter}`);
        return (collections.scheduled_publishing ?? [])
          .filter((record) => record.status === 'pending' && String(record.scheduled_at) <= match[1]!)
          .map((record) => ({ get: (field: string) => record[field], set: (field: string, value: unknown) => { record[field] = value; } }));
      }
      if (collection === 'knowledge_documents') {
        const match = /public_id = "([^"]+)"/.exec(filter);
        if (!match) throw new Error(`unsupported knowledge_documents filter: ${filter}`);
        const docs = collections.knowledge_documents ?? [];
        return docs
          .filter((record) => record.public_id === match[1])
          .map((record) => ({ get: (field: string) => record[field], set: (field: string, value: unknown) => { record[field] = value; } }));
      }
      return [];
    }, 
    save(record: { get: (field: string) => unknown; set: (field: string, value: unknown) => void }) {
      const raw = Object.fromEntries(
        ['public_id', 'locale', 'event_type', 'actor_public_id', 'target_type', 'target_public_id', 'payload', 'created_at', 'status', 'executed_at', 'error_message']
          .map((field) => [field, record.get(field)])
          .filter(([, value]) => value !== undefined),
      );
      const isDoc = (collections.knowledge_documents ?? []).some((doc) => doc.public_id === raw.public_id);
      const collection = 'event_type' in raw ? 'audit_log' : isDoc ? 'knowledge_documents' : 'scheduled_publishing';
      const records = collections[collection] ?? [];
      const index = records.findIndex((item) => item.public_id === raw.public_id);
      if (index >= 0) records[index] = { ...records[index], ...raw };
      else records.push({ id: `pb-${nextId++}`, ...raw });
    },
  };
  return { app, collections };
}

interface HookEnvironment {
  cronAdd: (name: string, schedule: string, handler: () => void) => void;
  $app: unknown;
  Record: new (data: Record<string, unknown>, collection: string) => { get(key: string): unknown; set(key: string, value: unknown): void };
  captured: { name: string; schedule: string; handler?: () => void };
}

function loadHook(env: HookEnvironment) {
  const source = readFileSync(hookPath, 'utf8');
  const run = new Function('cronAdd', '$app', 'Record', `${source}\nreturn runScheduledPublishing;`) as (
    cronAdd: HookEnvironment['cronAdd'],
    app: unknown,
    RecordCtor: HookEnvironment['Record'],
  ) => (app: unknown) => void;
  return run(env.cronAdd, env.$app, env.Record);
}

function hookEnvironment(app: unknown, captured: HookEnvironment['captured']): HookEnvironment {
  return {
    $app: app,
    captured,
    cronAdd: (name, schedule, handler) => {
      captured.name = name;
      captured.schedule = schedule;
      captured.handler = handler;
    },
    Record: class {
      private data: Record<string, unknown>;
      constructor(data: Record<string, unknown>) { this.data = { ...data }; }
      get(key: string) { return this.data[key]; }
      set(key: string, value: unknown) { this.data[key] = value; }
    },
  };
}

describe('scheduled publishing PocketBase hook', () => {
  const now = new Date().toISOString();
  const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const document = {
    id: 'pb-doc', public_id: 'DOC1', locale: 'en', title: 'Doc', slug: 'doc', content: '{}',
    format: 'markdown', status: 'review', author_public_id: 'AUTHOR', published_at: null, tags: '[]',
  };

  function makeEnv() {
    const captured = { name: '', schedule: '' } as HookEnvironment['captured'];
    const fake = createFakeApp({
      scheduled_publishing: [
        { id: 'pb-s1', public_id: 'S1', locale: 'en', target_type: 'document', target_public_id: 'DOC1', action: 'publish', scheduled_at: now, status: 'pending', created_by: 'AUTHOR', error_message: null },
        { id: 'pb-s2', public_id: 'S2', locale: 'en', target_type: 'document', target_public_id: 'DOC1', action: 'archive', scheduled_at: future, status: 'pending', created_by: 'AUTHOR', error_message: null },
      ],
      knowledge_documents: [{ ...document }],
      audit_log: [],
    });
    return { fake, captured, env: hookEnvironment(fake.app, captured) };
  }

  test('registers the cron job with the expected schedule', () => {
    const { env, captured } = makeEnv();
    loadHook(env);
    expect(captured.name).toBe('scheduled-publishing');
    expect(captured.schedule).toBe('* * * * *');
    expect(typeof captured.handler).toBe('function');
  });

  test('executes due records, marks them executed, and writes audit entries', () => {
    const { env, captured, fake } = makeEnv();
    loadHook(env);
    captured.handler!();
    const due = fake.collections.scheduled_publishing!.find((record) => record.public_id === 'S1')!;
    console.log('S1 status:', due.status, 'executed_at:', due.executed_at);
    const pending = fake.collections.scheduled_publishing!.find((record) => record.public_id === 'S2')!;
    expect(due.status).toBe('executed');
    expect(due.executed_at).toBeTruthy();
    expect(pending.status).toBe('pending');
    expect(fake.collections.knowledge_documents![0]!.status).toBe('published');
    expect(fake.collections.knowledge_documents![0]!.published_at).toBeTruthy();
    expect(fake.collections.audit_log).toHaveLength(1);
    expect(fake.collections.audit_log![0]!.event_type).toBe('scheduled.publish');
  });

  test('records failure and error_message when the target document is missing', () => {
    const captured = { name: '', schedule: '' } as HookEnvironment['captured'];
    const fake = createFakeApp({
      scheduled_publishing: [
        { id: 'pb-s3', public_id: 'S3', locale: 'en', target_type: 'document', target_public_id: 'MISSING', action: 'publish', scheduled_at: now, status: 'pending', created_by: 'AUTHOR' },
      ],
      knowledge_documents: [],
      audit_log: [],
    });
    loadHook(hookEnvironment(fake.app, captured));
    captured.handler!();
    const failed = fake.collections.scheduled_publishing![0]!;
    expect(failed.status).toBe('failed');
    expect(failed.error_message).toContain('document not found');
    expect(fake.collections.audit_log![0]!.event_type).toBe('scheduled.failed');
  });
});
