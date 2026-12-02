import type { SearchPort } from '@allah-com/ports';

export interface SearchUiProps {
  readonly search: SearchPort;
  readonly locale: string;
  readonly query: string;
}

export async function searchWithPort({ search, locale, query }: SearchUiProps) {
  const page = await search.search(query, locale, { limit: 20 });
  return page.items.map((hit) => ({ id: hit.id, title: hit.title, type: hit.type }));
}
