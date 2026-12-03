import { describe, expect, test } from 'bun:test';
import type { PersistencePort } from '@allah-com/ports';
import {
  AuthService,
  CommunityService,
  ConceptService,
  KnowledgeService,
  OntologyService,
  ResearchService,
} from './index';

type RepositoryStub = PersistencePort['repositories']['concepts'];
type RepositoryOverrides = Partial<Record<keyof PersistencePort['repositories'], Partial<RepositoryStub>>>;

function persistence(overrides: RepositoryOverrides = {}): PersistencePort {
  const emptyPage = { items: [], nextCursor: null };
  const repository: RepositoryStub = {
    findById: async () => null,
    findByPublicId: async () => null,
    findByProviderId: async () => null,
    list: async () => emptyPage,
    create: async (publicId: string) => ({ publicId, providerId: 'provider-1', entity: {} }),
    update: async (publicId: string) => ({ publicId, providerId: 'provider-1', entity: {} }),
    delete: async () => undefined,
  };
  return {
    capabilities: {
      transactions: 'none',
      cursorPagination: false,
      offsetPagination: true,
      optimisticConcurrency: false,
      atomicUpsert: false,
      fullText: false,
      realtime: false,
      vector: false,
    },
    repositories: {
      concepts: { ...repository, ...overrides.concepts },
      ontologies: { ...repository, ...overrides.ontologies },
      sources: { ...repository, ...overrides.sources },
      research: { ...repository, ...overrides.research },
      community: { ...repository, ...overrides.community },
    },
    search: {
      capabilities: {
        fullText: false,
        faceted: false,
        localizedAnalyzers: false,
        relevanceScores: false,
      },
      search: async () => ({ items: [], nextCursor: null }),
    },
    health: async () => ({ status: 'ok', provider: 'test' }),
  };
}

describe('phase-1 application services', () => {
  test('concept service lists published concepts through persistence', async () => {
    const concepts = {
      findByPublicId: async () => null,
      findByProviderId: async () => null,
      list: async () => ({
        items: [{
          publicId: '01HF7YAT000000000000',
          slug: 'truth',
          labels: { id: 'Kebenaran', en: 'Truth', ar: 'الحقيقة' },
          status: 'published',
          summary: [{ locale: 'en', value: 'A summary' }],
        }],
        nextCursor: null,
      }),
      create: async (publicId: string) => ({ publicId, providerId: 'provider-1', entity: {} }),
    };
    const result = await new ConceptService(persistence({ concepts })).list('en');
    expect(result[0]?.label).toBe('Truth');
    expect(result[0]?.publicId).toBe('01HF7YAT000000000000');
  });

  test('ontology service validates stored graph shape', async () => {
    const result = await new OntologyService(persistence()).validateStoredGraph();
    expect(result).toEqual({ terms: 0, hasCycle: false });
  });

  test('knowledge service maps source status honestly', async () => {
    const sources = {
      findByPublicId: async () => null,
      findByProviderId: async () => null,
      list: async () => ({
        items: [{ publicId: 'source-1', status: 'needs-review' }],
        nextCursor: null,
      }),
      create: async (publicId: string) => ({ publicId, providerId: 'provider-1', entity: {} }),
    };
    const result = await new KnowledgeService(persistence({ sources })).listSourceQuality();
    expect(result[0]?.quality).toBe('needs-review');
  });

  test('research service rejects claims without evidence', async () => {
    const research = {
      findByPublicId: async () => null,
      findByProviderId: async () => null,
      list: async () => ({
        items: [{
          publicId: 'claim-1',
          kind: 'claim',
          statement: 'unsupported',
          evidencePublicIds: [],
          revision: 1,
          status: 'draft',
        }],
        nextCursor: null,
      }),
      create: async (publicId: string) => ({ publicId, providerId: 'provider-1', entity: {} }),
    };
    let failed = false;
    try {
      await new ResearchService(persistence({ research })).listValidRecords();
    } catch {
      failed = true;
    }
    expect(failed).toBe(true);
  });

  test('community service enforces role authorization', async () => {
    const community = {
      findByPublicId: async () => ({ publicId: 'member-1', displayName: 'Member', roles: ['member'] }),
      findByProviderId: async () => null,
      list: async () => ({ items: [], nextCursor: null }),
      create: async (publicId: string) => ({ publicId, providerId: 'provider-1', entity: {} }),
    };
    let failed = false;
    try {
      await new CommunityService(persistence({ community })).assertActorCan('member-1', 'admin');
    } catch {
      failed = true;
    }
    expect(failed).toBe(true);
  });

  test('auth service sends a localized verification template', async () => {
    let sent: { to: string; templates: readonly { locale: string }[] } | undefined;
    const mail = {
      capabilities: { html: false, templates: true, bulk: false },
      send: async (message: { to: string; templates: readonly { locale: string }[] }) => {
        sent = message;
        return { providerMessageId: null, locale: 'id' as const };
      },
    };
    await new AuthService({ persistence: persistence(), mail }).sendVerification({
      email: 'user@example.com',
      locale: 'id',
      publicId: '01HF7YAT000000000000',
    });
    expect(sent?.to).toBe('user@example.com');
    expect(sent?.templates[0]?.locale).toBe('id');
  });
});
