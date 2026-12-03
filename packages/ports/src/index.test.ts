import { describe, expect, test } from 'bun:test';
import type { Ports, ConceptRepository, CapabilityProfile } from './index';

describe('ports-contracts', () => {
  test('Ports bundle exposes all canonical port categories', () => {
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
    const concepts: ConceptRepository = {
      findById: async () => null,
      findBySlug: async () => null,
      listPublished: async () => ({ items: [], nextCursor: null }),
      create: async (input) => ({ id: 'x', ...input }),
    };
    const ports: Ports = {
      capabilities: capability,
      concepts,
      files: {
        capabilities: { download: true, delete: true, checksum: true, signedUrls: false },
        upload: async (input) => ({
          id: 'f',
          storageKey: 'f',
          filename: input.filename,
          mimeType: input.mimeType,
          size: input.body.byteLength,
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
    expect(Object.keys(ports).sort()).toEqual(['capabilities', 'concepts', 'files', 'mail', 'realtime', 'search']);
    expect(capability.transactions).toBe('none');
  });
});
