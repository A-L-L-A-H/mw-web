import { describe, expect, test } from 'bun:test';
import type { Page, PageRequest } from '@allah-com/ports';
import { createPocketBasePersistenceAdapter, type ProviderRecord, type RecordGateway } from './adapter-core';

function gateway(records: ProviderRecord[]): RecordGateway {
  let nextId = 1;
  return {
    list: async (_collection: string, _request: PageRequest): Promise<Page<ProviderRecord>> => ({
      items: records,
      nextCursor: null,
    }),
    findByPublicId: async (_collection: string, publicId: string) => records.find((r) => r.public_id === publicId) ?? null,
    findByProviderId: async (_collection: string, providerId: string) => records.find((r) => r.id === providerId) ?? null,
    create: async (_collection: string, input: Record<string, unknown>) => {
      const record = { id: `pb-${nextId++}`, public_id: String(input.public_id ?? ''), ...input };
      records.push(record);
      return record;
    },
    update: async (_collection: string, providerId: string, input: Record<string, unknown>) => {
      const idx = records.findIndex((r) => r.id === providerId);
      const existing = records[idx];
      if (!existing) throw new Error(`Record ${providerId} not found`);
      const updated = { ...existing, ...input, id: providerId, public_id: existing.public_id };
      records[idx] = updated;
      return updated;
    },
    delete: async (_collection: string, providerId: string) => {
      const idx = records.findIndex((r) => r.id === providerId);
      if (idx !== -1) records.splice(idx, 1);
    },
  };
}

describe('PocketBase persistence adapter', () => {
  test('declares honest capability profile', async () => {
    const adapter = createPocketBasePersistenceAdapter({ gateway: gateway([]) });
    expect(adapter.capabilities).toEqual({
      transactions: 'none', cursorPagination: false, offsetPagination: true,
      optimisticConcurrency: false, atomicUpsert: false,
      fullText: false, realtime: false, vector: false,
    });
    expect(await adapter.health()).toEqual({ status: 'ok', provider: 'pocketbase' });
  });

  test('maps public ID to provider ID without exposing provider type in port', async () => {
    const adapter = createPocketBasePersistenceAdapter({ gateway: gateway([]) });
    const envelope = await adapter.repositories.concepts.create('PUBLIC-1', { slug: 'truth' });
    expect(envelope.publicId).toBe('PUBLIC-1');
    expect(envelope.providerId).toBe('pb-1');
    const found = await adapter.repositories.concepts.findByProviderId('pb-1');
    expect(found?.public_id).toBe('PUBLIC-1');
  });

  test('rejects a create without stable public ID', async () => {
    const adapter = createPocketBasePersistenceAdapter({ gateway: gateway([]) });
    let failed = false;
    try { await adapter.repositories.concepts.create('', {}); } catch { failed = true; }
    expect(failed).toBe(true);
  });
});
