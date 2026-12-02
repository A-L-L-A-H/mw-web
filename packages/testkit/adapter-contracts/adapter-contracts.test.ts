import { expect, test } from 'bun:test';
import { createKnowledgeSearchAdapter } from '../../adapters/search-pocketbase/src/index';
import { createPocketBasePersistenceAdapter } from '../../adapters/persistence-pocketbase/src/index';

test('search adapter exposes full-text capability', () => {
  const adapter = createKnowledgeSearchAdapter({
    async query(request) {
      return { items: [{ id: request.query, type: 'concept', publicId: 'C1', title: request.query, locale: request.locale, score: 1 }], nextCursor: null };
    },
  });
  expect(adapter.capabilities.fullText).toBe(true);
});

test('persistence adapter advertises honest transaction capability', async () => {
  const adapter = await createPocketBasePersistenceAdapter();
  expect(adapter.capabilities.transactions).toBe('none');
  expect((await adapter.health()).status).toBe('ok');
});
