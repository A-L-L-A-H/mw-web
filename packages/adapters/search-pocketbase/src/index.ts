import type { SearchCapabilityProfile, SearchPage, SearchPort, SearchRequest } from '../../../ports/src/search';

export interface SearchGateway {
  query(request: SearchRequest): Promise<SearchPage>;
}

export function createKnowledgeSearchAdapter(gateway: SearchGateway): SearchPort {
  const capabilities: SearchCapabilityProfile = { fullText: true, faceted: false, localizedAnalyzers: true, relevanceScores: true };
  return { capabilities, async search(request) { return gateway.query(request); } };
}
