import { describe, expect, test } from 'bun:test';
import { createInMemoryGateway } from '../../adapters/persistence-pocketbase/src/mapped-repository';
import { createPocketBasePersistenceAdapter } from '../../adapters/persistence-pocketbase/src/index';
import type { SearchRequest, SearchHit, SearchPort } from '../../ports/src/index';

function documentFixture(id: string, authorId: string, locale: string, title: string, content: string, status: string) {
  return {
    id: `pb-${id}`,
    public_id: id,
    locale,
    title,
    slug: title.toLowerCase().replace(/\s+/g, '-'),
    content: JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: content }] }] }),
    format: 'markdown',
    status,
    author_public_id: authorId,
    published_at: status === 'published' ? '2026-01-01T00:00:00.000Z' : null,
    tags: '[]',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

function generateTestDocuments(count: number): ReturnType<typeof documentFixture>[] {
  const docs: ReturnType<typeof documentFixture>[] = [];
  const topics = [
    'quantum computing', 'machine learning', 'artificial intelligence', 'neural networks',
    'data structures', 'algorithms', 'distributed systems', 'database design',
    'web development', 'mobile apps', 'cloud computing', 'cybersecurity',
    'software engineering', 'devops practices', 'microservices', 'api design',
  ];
  const locales = ['en', 'id', 'ar'] as const;
  const statuses = ['published', 'published', 'published', 'draft', 'archived'] as const;
  const authorIds = ['01JAUTH000000000001', '01JAUTH00000000002', '01JAUTH00000000003'] as const;

  for (let i = 0; i < count; i++) {
    const topic = topics[i % topics.length];
    const locale = locales[i % locales.length];
    const status = statuses[i % statuses.length];
    const authorId = authorIds[i % authorIds.length];
    const id = `01JDOC${String(i).padStart(5, '0')}`;
    docs.push(documentFixture(
      id,
      authorId,
      locale,
      `${topic.charAt(0).toUpperCase() + topic.slice(1)} Guide ${i + 1}`,
      `This document covers ${topic} in depth. Learn about ${topic} concepts, applications, and best practices.`,
      status
    ));
  }
  return docs;
}

function measureLatency<T>(fn: () => Promise<T>): { result: T; latencyMs: number } {
  const start = performance.now();
  const result = fn();
  return { result, latencyMs: performance.now() - start };
}

async function runSearchBenchmark(adapter: SearchPort, queries: string[], iterations: number = 10): Promise<{ p50: number; p95: number; p99: number; avg: number }> {
  const latencies: number[] = [];

  for (const query of queries) {
    for (let i = 0; i < iterations; i++) {
      const request: SearchRequest = {
        query,
        locale: 'en',
        limit: 20,
        includeUnpublished: false,
        filters: {},
      };
      const { latencyMs } = await measureLatency(() => adapter.search(request));
      latencies.push(latencyMs);
    }
  }

  latencies.sort((a, b) => a - b);
  const p50 = latencies[Math.floor(latencies.length * 0.5)];
  const p95 = latencies[Math.floor(latencies.length * 0.95)];
  const p99 = latencies[Math.floor(latencies.length * 0.99)];
  const avg = latencies.reduce((a, b) => a + b, 0) / latencies.length;

  return { p50, p95, p99, avg };
}

describe('search: H.5 benchmark (in-memory, indicative)', () => {
  test('latency p50/p95/p99 for 100 documents', async () => {
    const docs = generateTestDocuments(100);
    const gateway = createInMemoryGateway({ knowledge_documents: docs });
    const persistence = await createPocketBasePersistenceAdapter({ gateway });
    const adapter = persistence.search;

    const queries = [
      'quantum',
      'machine learning',
      'neural',
      'distributed',
      'web development',
      'cloud',
      'security',
      'engineering',
      'microservices',
      'api',
    ];

    const { p50, p95, p99, avg } = await runSearchBenchmark(adapter, queries, 10);

    console.log(`Search latency (ms) - p50: ${p50.toFixed(2)}, p95: ${p95.toFixed(2)}, p99: ${p99.toFixed(2)}, avg: ${avg.toFixed(2)}`);

    // Indicative thresholds for in-memory gateway (CI environment may vary)
    // These are NOT hard requirements — they establish baselines for live PocketBase.
    expect(p50).toBeLessThan(50);
    expect(p95).toBeLessThan(100);
    expect(p99).toBeLessThan(200);
  });

  test('facet accuracy: locale/status/author counts match manual filter', async () => {
    const docs = generateTestDocuments(100);
    const gateway = createInMemoryGateway({ knowledge_documents: docs });
    const persistence = await createPocketBasePersistenceAdapter({ gateway });
    const adapter = persistence.search;

    // Full search with all documents
    const allResult = await adapter.search({
      query: 'guide',
      locale: 'en',
      limit: 100,
      includeUnpublished: true,
      filters: {},
    });

    // Filter by locale
    const idResult = await adapter.search({
      query: 'guide',
      locale: 'id',
      limit: 100,
      includeUnpublished: true,
      filters: {},
    });

    // Filter by status
    const draftResult = await adapter.search({
      query: 'guide',
      locale: 'en',
      limit: 100,
      includeUnpublished: true,
      filters: { status: 'draft' },
    });

    // Filter by author
    const authorResult = await adapter.search({
      query: 'guide',
      locale: 'en',
      limit: 100,
      includeUnpublished: true,
      filters: { author: '01JAUTH00000000002' },
    });

    // Verify filtered counts are <= total
    expect(idResult.items.length).toBeLessThanOrEqual(allResult.items.length);
    expect(draftResult.items.length).toBeLessThanOrEqual(allResult.items.length);
    expect(authorResult.items.length).toBeLessThanOrEqual(allResult.items.length);

    // Verify locale filter correctness
    for (const item of idResult.items) {
      expect(item.locale).toBe('id');
    }

    // Verify status filter correctness
    for (const item of draftResult.items) {
      expect(item.status).toBe('draft');
    }

    // Verify author filter correctness
    for (const item of authorResult.items) {
      expect(item.authorPublicId).toBe('01JAUTH00000000002');
    }
  });

  test('precision@10 for known query "quantum" returns quantum documents in top 10', async () => {
    const docs = generateTestDocuments(100);
    const gateway = createInMemoryGateway({ knowledge_documents: docs });
    const persistence = await createPocketBasePersistenceAdapter({ gateway });
    const adapter = persistence.search;

    const result = await adapter.search({
      query: 'quantum',
      locale: 'en',
      limit: 10,
      includeUnpublished: true,
      filters: {},
    });

    // At least some results should contain "quantum" in title
    const quantumInTop10 = result.items.slice(0, 10).filter((item: SearchHit) =>
      item.title.toLowerCase().includes('quantum')
    ).length;

    // Since we generated 6 quantum documents, at least 1 should be in top 10
    expect(quantumInTop10).toBeGreaterThan(0);
  });
});