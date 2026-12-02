import { describe, expect, test } from 'bun:test';
import type { Ports, ConceptRepository, CapabilityProfile } from './index';

describe('ports-contracts', () => {
  test('Ports bundle exposes all canonical port categories', () => {
    const capability: CapabilityProfile = {
      transactions: 'none', cursorPagination: true, offsetPagination: true,
      fullTextSearch: false, realtime: false, fileStorage: true,
    };
    const concepts: ConceptRepository = {
      findById: async () => null, findBySlug: async () => null,
      listPublished: async () => ({ items: [], nextCursor: null }), create: async (i) => ({ id: 'x', ...i }),
    };
    const ports: Ports = {
      capabilities: capability, concepts,
      files: { upload: async (i) => ({ id: 'f', storageKey: 'f', filename: i.filename, mimeType: i.mimeType, size: i.body.byteLength }), download: async () => null, delete: async () => false },
      search: { search: async () => ({ items: [], nextCursor: null }) },
      mail: { capabilities: { html: false, templates: true, bulk: false }, send: async () => ({ providerMessageId: null, locale: 'en' }) },
      realtime: { capabilities: { publish: true, subscribe: false, replay: false }, publish: async () => undefined, subscribe: () => ({ close: () => undefined }) },
    };
    expect(Object.keys(ports).sort()).toEqual(['capabilities', 'concepts', 'files', 'mail', 'realtime', 'search']);
    expect(capability.transactions).toBe('none');
  });
});
