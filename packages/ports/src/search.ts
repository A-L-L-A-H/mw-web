export interface SearchRequest {
  readonly query: string;
  readonly locale: string;
  readonly limit?: number;
  readonly cursor?: string;
  /** Set only by trusted callers after authorization; defaults to published documents. */
  readonly includeUnpublished?: boolean;
  readonly filters?: SearchFilters;
}

export interface SearchFilters {
  readonly type?: string;
  readonly ontology?: string;
  readonly status?: string;
  readonly author?: string;
}

export interface SearchHit {
  readonly publicId: string;
  readonly type: string;
  readonly title: string;
  readonly locale: string;
  readonly score: number;
  readonly highlights?: readonly string[];
  readonly status?: string;
  readonly authorPublicId?: string;
}

export interface SearchPage {
  readonly items: readonly SearchHit[];
  readonly nextCursor: string | null;
  readonly totalCount?: number;
}

export interface SearchCapabilityProfile {
  readonly fullText: boolean;
  readonly faceted: boolean;
  readonly localizedAnalyzers: boolean;
  readonly relevanceScores: boolean;
}

export interface SearchPort {
  readonly capabilities: SearchCapabilityProfile;
  search(request: SearchRequest): Promise<SearchPage>;
}
