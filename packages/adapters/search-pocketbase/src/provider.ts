import { UnsupportedOperationError } from '@allah-com/ports';
import type {
  SearchCapabilityProfile,
  SearchPage,
  SearchPort,
  SearchRequest,
  SearchHit,
  SearchFilters,
} from '@allah-com/ports';

export interface PocketBaseSearchResult {
  readonly items: readonly Record<string, unknown>[];
  readonly totalItems: number;
  readonly totalPages: number;
  readonly page: number;
  readonly perPage: number;
  readonly nextCursor: string | null;
}

export interface PocketBaseSearchFilters {
  readonly locale?: string | undefined;
  readonly status?: string | undefined;
  readonly author?: string | undefined;
  readonly publishedOnly?: boolean | undefined;
}

/** Semantic search operation implemented by the PocketBase record gateway. */
export interface PocketBaseSearchGateway {
  search(
    collection: string,
    query: string,
    filters: PocketBaseSearchFilters,
    cursor: string | undefined,
    perPage: number,
    fields?: string,
  ): Promise<PocketBaseSearchResult>;
}

export interface SearchDocument {
  readonly publicId: string;
  readonly type: string;
  readonly title: string;
  readonly locale: string;
}

export interface SearchDocumentSource {
  list(): Promise<readonly SearchDocument[]>;
}

const pocketBaseCapabilities: SearchCapabilityProfile = {
  // PocketBase implements `~` with SQL LIKE contains matching, not an FTS index.
  fullText: false,
  faceted: false,
  localizedAnalyzers: false,
  relevanceScores: false,
};

const legacyCapabilities: SearchCapabilityProfile = {
  fullText: true,
  faceted: false,
  localizedAnalyzers: true,
  relevanceScores: true,
};

function flattenText(value: unknown): string {
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed && typeof parsed === 'object') return flattenText(parsed);
    } catch {
      // The content is plain text or HTML rather than serialized JSON.
    }
    return value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  if (Array.isArray(value)) return value.map(flattenText).filter(Boolean).join(' ');
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record.text === 'string') return record.text;
    return Object.values(record).map(flattenText).filter(Boolean).join(' ');
  }
  return '';
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildHighlights(title: string, content: unknown, query: string): readonly string[] {
  const source = `${title}\n${flattenText(content)}`;
  const terms = [...new Set(query.trim().split(/\s+/).filter((term) => term.length > 0))];
  const snippets: string[] = [];
  for (const term of terms) {
    const match = new RegExp(escapeRegExp(term), 'i').exec(source);
    if (!match || match.index === undefined) continue;
    const start = Math.max(0, match.index - 60);
    const end = Math.min(source.length, match.index + match[0].length + 60);
    const excerpt = source.slice(start, end);
    const safeTerm = escapeRegExp(term);
    const highlighted = escapeHtml(excerpt).replace(new RegExp(safeTerm, 'gi'), (value) => `<mark>${value}</mark>`);
    snippets.push(`${start > 0 ? '…' : ''}${highlighted}${end < source.length ? '…' : ''}`);
    if (snippets.length >= 5) break;
  }
  return snippets;
}

function mapToSearchHit(item: Record<string, unknown>, query: string): SearchHit {
  const title = String(item.title ?? '');
  const highlights = buildHighlights(title, item.content, query);
  return {
    publicId: String(item.public_id ?? ''),
    type: 'document',
    title,
    locale: String(item.locale ?? ''),
    score: 1,
    status: String(item.status ?? ''),
    authorPublicId: String(item.author_public_id ?? ''),
    ...(highlights.length > 0 ? { highlights } : {}),
  };
}

export function createPocketBaseSearchAdapter(gateway: PocketBaseSearchGateway): SearchPort {
  return {
    capabilities: pocketBaseCapabilities,
    async search(request: SearchRequest): Promise<SearchPage> {
      const query = request.query.trim();
      if (!query) return { items: [], nextCursor: null, totalCount: 0 };

      const filters: SearchFilters | undefined = request.filters;
      if (filters?.type && filters.type !== 'document') {
        throw new UnsupportedOperationError(`search type ${filters.type}`, 'pocketbase');
      }
      if (filters?.ontology) {
        throw new UnsupportedOperationError('ontology-filtered document search', 'pocketbase');
      }

      // Determine if user can see unpublished documents (has knowledge.document.workflow permission)
      const canSeeUnpublished = request.includeUnpublished === true;

      const limit = request.limit ?? 20;
      const cursor = request.cursor;
      const result = await gateway.search(
        'knowledge_documents',
        query,
        {
          locale: request.locale,
          status: filters?.status,
          author: filters?.author,
          publishedOnly: !canSeeUnpublished,
        },
        cursor,
        limit,
        'public_id,locale,title,content,status,author_public_id',
      );
      const items = result.items.map((item) => mapToSearchHit(item, query));
      return {
        items,
        nextCursor: result.nextCursor ?? null,
        totalCount: result.totalItems,
      };
    },
  };
}

/** Compatibility adapter retained for existing application/testkit call sites. */
export function createKnowledgeSearchAdapter(gateway: {
  query(request: SearchRequest): Promise<SearchPage>;
}): SearchPort {
  return {
    capabilities: legacyCapabilities,
    search: (request) => gateway.query(request),
  };
}

/** Compatibility adapter retained for the original phase 9 source-based API. */
export function createPocketBaseSearchProvider(source: SearchDocumentSource): SearchPort {
  return {
    capabilities: legacyCapabilities,
    async search(request: SearchRequest): Promise<SearchPage> {
      const query = request.query.trim().toLowerCase();
      if (!query) return { items: [], nextCursor: null };
      const matches = (await source.list())
        .filter((document) => (!request.locale || document.locale === request.locale) && document.title.toLowerCase().includes(query))
        .map((document) => ({ ...document, score: 1 }));
      const limit = request.limit ?? 20;
      const page = request.cursor === undefined ? 1 : Math.max(1, Number(request.cursor) || 1);
      const start = (page - 1) * limit;
      return {
        items: matches.slice(start, start + limit),
        nextCursor: matches.length > start + limit ? String(page + 1) : null,
      };
    },
  };
}
