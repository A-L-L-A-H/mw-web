import type { SearchCapabilityProfile, SearchPage, SearchPort, SearchRequest } from '../../../ports/src/search';

export interface SearchDocument {
  readonly publicId: string;
  readonly type: string;
  readonly title: string;
  readonly locale: string;
}

export interface SearchDocumentSource {
  list(): Promise<readonly SearchDocument[]>;
}

const capabilities: SearchCapabilityProfile = {
  fullText: true,
  faceted: false,
  localizedAnalyzers: true,
  relevanceScores: true,
};

export function createPocketBaseSearchProvider(source: SearchDocumentSource): SearchPort {
  return {
    capabilities,
    async search(request: SearchRequest): Promise<SearchPage> {
      const query = request.query.trim().toLowerCase();
      if (!query) return { items: [], nextCursor: null };
      const matches = (await source.list())
        .filter((document) => document.locale === request.locale && document.title.toLowerCase().includes(query))
        .map((document) => ({ ...document, score: 1 }));
      const limit = request.limit ?? 20;
      return { items: matches.slice(0, limit), nextCursor: matches.length > limit ? String(limit) : null };
    },
  };
}
