import { describe, expect, test } from 'bun:test';
import { ListPublishedConcepts } from './index';
import type { Ports, CapabilityProfile } from '@allah-com/ports';

describe('application-ports', () => {
  test('use case depends only on ports and domain', async () => {
    const capability: CapabilityProfile = {
      transactions: 'none',
      cursorPagination: true,
      offsetPagination: true,
      fullTextSearch: false,
      realtime: false,
      fileStorage: true,
    };
    const ports: Ports = {
      capabilities: capability,
      concepts: {
        listPublished: async () => ({
          items: [{
            publicId: '01HF7YAT000000000000',
            slug: 'x',
            labels: { id: 'X', en: 'Xe', ar: 'X' },
            status: 'published' as const,
            summary: [{ locale: 'en' as const, value: 'summary' }],
          }],
          nextCursor: null,
        }),
      },
      files: { upload: async (i) => ({ id: 'f', storageKey: 'f', filename: i.filename, mimeType: i.mimeType, size: i.body.byteLength }), download: async () => null, delete: async () => false },
      search: { search: async () => ({ items: [], nextCursor: null }) },
      mail: { capabilities: { html: false, templates: true, bulk: false }, send: async () => ({ providerMessageId: null, locale: 'en' }) },
      realtime: { capabilities: { publish: true, subscribe: false, replay: false }, publish: async () => undefined, subscribe: () => ({ close: () => undefined }) },
    };
    const result = await new ListPublishedConcepts(ports).execute('en');
    expect(result[0]?.label).toBe('Xe');
  });
});
