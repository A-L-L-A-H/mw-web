import { expect, test } from 'bun:test';
import { canAccessEditorial } from '../../apps/web/src/middleware/editorial';
import { EditorialShell } from '../../apps/web/src/modules/editorial/shell';
import {
  dueForPublication,
  markScheduledPublished,
  rollbackPublication,
  synchronizedFileMetadata,
  toFileMetadata,
  transitionPublishingStatus,
} from '../../packages/application/src/index';
import { createLocalFileStorageAdapter } from '../../packages/adapters/file-local/src/index';
import { createPocketBaseSearchProvider } from '../../packages/adapters/search-pocketbase/src/provider';
import { createInMemoryRealtimeAdapter } from '../../packages/adapters/realtime-pocketbase/src/index';
import { createOutboxRecord, dispatchOutbox } from '../../apps/api/src/workers/outbox';
import { PresenceIndicator } from '../../apps/web/src/modules/realtime/presence';
import { NotificationCenter } from '../../apps/web/src/modules/realtime/notifications';

const render = (node: unknown): string => {
  const seen: string[] = [];
  const walk = (value: unknown): void => {
    if (!value || typeof value !== 'object') {
      if (typeof value === 'string') seen.push(value);
      return;
    }
    if (Array.isArray(value)) { value.forEach(walk); return; }
    if (typeof (value as { type?: unknown }).type === 'function' && 'props' in (value as Record<string, unknown>)) {
      const element = value as { type: (props: Record<string, unknown>) => unknown; props: Record<string, unknown> };
      walk(element.type(element.props));
      walk(element.props);
      return;
    }
    for (const item of Object.values(value as Record<string, unknown>)) walk(item);
  };
  walk(node);
  return Array.from(new Set(seen)).join(' | ');
};

test('editorial-shell and publishing-workflow', () => {
  expect(canAccessEditorial(['knowledge.document.publish'])).toBe(true);
  expect(render(EditorialShell({ permissions: ['knowledge.document.publish'], items: [] }))).toContain('Editorial Workspace');
  expect(render(EditorialShell({ permissions: [], items: [] }))).toContain('Editorial access required.');
  expect(transitionPublishingStatus('draft', 'in_review')).toBe('in_review');
  expect(() => transitionPublishingStatus('published', 'draft')).toThrow();
});

test('scheduled publishing and rollback', () => {
  const schedule = { documentPublicId: 'D1', publishAt: '2026-12-02T00:00:00.000Z', status: 'approved' as const };
  expect(dueForPublication(schedule, '2026-12-03T00:00:00.000Z')).toBe(true);
  expect(markScheduledPublished(schedule).status).toBe('published');
  const current = { revisionPublicId: 'R2', documentPublicId: 'D1', version: 2, status: 'published' as const };
  const target = { revisionPublicId: 'R1', documentPublicId: 'D1', version: 1, status: 'approved' as const };
  expect(rollbackPublication(current, target).version).toBe(1);
});

test('file-local adapter and metadata sync', async () => {
  const root = '.plan/20261202-073946-allah-com-mvp/tmp-files';
  const files = createLocalFileStorageAdapter({ root });
  expect(files.capabilities.signedUrls).toBe(false);
  const uploaded = await files.upload({ filename: 'a.txt', mimeType: 'text/plain', body: new Uint8Array([1, 2, 3]), publicId: 'f1' });
  expect((await files.download('f1'))?.byteLength).toBe(3);
  const metadata = toFileMetadata(uploaded, 'U1');
  expect(metadata.accessClassification).toBe('protected');
  expect(synchronizedFileMetadata([uploaded], [metadata])).toHaveLength(1);
  expect(await files.delete('f1')).toBe(true);
});

test('search-provider and realtime outbox', async () => {
  const search = createPocketBaseSearchProvider({
    async list() {
      return [{ publicId: 'C1', type: 'concept', title: 'Knowledge', locale: 'id' }];
    },
  });
  expect((await search.search({ query: 'knowledge', locale: 'id' })).items[0]?.publicId).toBe('C1');
  const realtime = createInMemoryRealtimeAdapter();
  let received = '';
  realtime.subscribe('document.published', (event) => { received = event.aggregatePublicId; });
  const record = createOutboxRecord('OUT1', {
    id: 'E1', type: 'document.published', occurredAt: '2026-12-02T00:00:00.000Z', aggregatePublicId: 'D1', payload: {},
  });
  const dispatched = await dispatchOutbox([record], realtime);
  expect(dispatched[0]?.published).toBe(true);
  expect(received).toBe('D1');
});

test('presence and notification center', () => {
  expect(render(PresenceIndicator({ state: { onlineCount: 3, viewerPublicIds: ['U1'] } }))).toContain('online');
  expect(render(NotificationCenter({ items: [{ publicId: 'N1', message: 'Published', read: false }] }))).toContain('unread');
});
