export interface SearchRequest {
  readonly query: string;
  readonly locale: string;
  readonly limit?: number;
  readonly cursor?: string;
}

export interface SearchHit {
  readonly publicId: string;
  readonly type: string;
  readonly title: string;
  readonly locale: string;
  readonly score: number;
}

export interface SearchPage {
  readonly items: readonly SearchHit[];
  readonly nextCursor: string | null;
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
