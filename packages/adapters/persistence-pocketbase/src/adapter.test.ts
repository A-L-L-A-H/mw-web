import { describe, expect, test } from 'bun:test';
import { createPocketBasePersistenceAdapter } from './index';
import { createInMemoryGateway } from './mapped-repository';

describe('pocketbase-adapter', () => {
  test('declares honest capability profile', async () => {
    const adapter = await createPocketBasePersistenceAdapter();
    expect(adapter.capabilities).toEqual({
      transactions: 'none', cursorPagination: true, offsetPagination: true,
      optimisticConcurrency: false, atomicUpsert: false,
      fullText: false, realtime: false, vector: false,
    });
    expect(await adapter.health()).toEqual({ status: 'ok', provider: 'in-memory' });
  });

  test('maps stable public ID to provider record ID', async () => {
    const adapter = await createPocketBasePersistenceAdapter();
    const envelope = await adapter.repositories.concepts.create('PUBLIC-1', { slug: 'truth' });
    expect(envelope.publicId).toBe('PUBLIC-1');
    expect(envelope.providerId).toBe('pb-1');
    const found = await adapter.repositories.concepts.findByProviderId('pb-1');
    expect(found?.public_id).toBe('PUBLIC-1');
  });

  test('seed records can be listed through an injected gateway', async () => {
    const gateway = createInMemoryGateway({ concepts: [
      { id: 'pb-existing', public_id: 'PUBLIC-EXISTING', slug: 'mercy' },
    ] });
    const page = await gateway.list('concepts', { limit: 10 });
    expect(page.items[0]?.public_id).toBe('PUBLIC-EXISTING');
  });

  test('in-memory gateway filters records by locale', async () => {
    const gateway = createInMemoryGateway({ concepts: [
      { id: 'pb-id', public_id: 'PUBLIC-ID', locale: 'id' },
      { id: 'pb-en', public_id: 'PUBLIC-EN', locale: 'en' },
    ] });
    const page = await gateway.list('concepts', { limit: 10, locale: 'en' });
    expect(page.items.map((item) => item.public_id)).toEqual(['PUBLIC-EN']);
  });

  test('create without stable public ID fails', async () => {
    const adapter = await createPocketBasePersistenceAdapter();
    let failed = false;
    try { await adapter.repositories.concepts.create('', {}); } catch { failed = true; }
    expect(failed).toBe(true);
  });
});
