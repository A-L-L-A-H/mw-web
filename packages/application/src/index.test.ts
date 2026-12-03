import { describe, expect, test } from 'bun:test';
import { ListPublishedConcepts } from './index';
import type { Ports, CapabilityProfile } from '@allah-com/ports';

describe('application-ports', () => {
  test('use case depends only on ports and domain', async () => {
    const capability: CapabilityProfile = {
      transactions: 'none',
      cursorPagination: true,
      offsetPagination: true,
      optimisticConcurrency: false,
      atomicUpsert: false,
      fullText: false,
      realtime: false,
      vector: false,
    };
    const ports: Ports = {
      capabilities: capability,
      concepts: {
        findById: async () => null,
        findBySlug: async () => null,
        create: async (input) => ({ id: '01HF7YAT000000000000', ...input }),
        listPublished: async () => ({
          items: [{
            id: '01HF7YAT000000000000',
            slug: 'x',
            labels: { id: 'X', en: 'Xe', ar: 'X' },
            status: 'published' as const,
            publicId: '01HF7YAT000000000000',
            summary: [{ locale: 'en' as const, value: 'summary' }],
          }],
          nextCursor: null,
        }),
      },
      files: {
        capabilities: { download: true, delete: true, checksum: true, signedUrls: false },
        upload: async (i) => ({
          id: 'f',
          storageKey: 'f',
          filename: i.filename,
          mimeType: i.mimeType,
          size: i.body.byteLength,
          checksum: null,
          createdAt: null,
        }),
        download: async () => null,
        delete: async () => false,
      },
      search: {
        capabilities: { fullText: true, faceted: false, localizedAnalyzers: false, relevanceScores: false },
        search: async () => ({ items: [], nextCursor: null }),
      },
      mail: {
        capabilities: { html: false, templates: true, bulk: false },
        send: async () => ({ providerMessageId: null, locale: 'en' }),
      },
      realtime: {
        capabilities: { publish: true, subscribe: false, replay: false },
        publish: async () => undefined,
        subscribe: () => ({ close: () => undefined }),
      },
    };
    const result = await new ListPublishedConcepts(ports).execute('en');
    expect(result[0]?.label).toBe('Xe');
  });
});
