import { expect, test } from 'bun:test';
import type { FileObject, SearchHit, SearchPort } from '@allah-com/ports';
import { ConceptList } from '../../apps/web/src/modules/public/concept-list';
import { ConceptDetailShell } from '../../apps/web/src/modules/public/concept-detail';
import { EditorialCards } from '../../apps/web/src/modules/public/editorial-cards';
import { PublicProposals } from '../../apps/web/src/modules/public/proposals';
import { ResearchIndex } from '../../apps/web/src/modules/public/research-index';
import { Navigation } from '../../apps/web/src/modules/public/navigation';
import { buildLocalizedPath } from '../../apps/web/src/middleware/i18n';
import { searchWithPort } from '../../apps/web/src/modules/public/search';
import { uploadWithPort } from '../../apps/web/src/modules/public/upload';
import { localizedConcept, publicConcepts } from '../../apps/web/src/modules/public/model';

const searchPort: SearchPort = {
  async search(query, locale) {
    const hits: SearchHit[] = query
      ? [{ id: 'HIT-001', type: 'concept', title: `${query} in ${locale}`, locale, score: 1 }]
      : [];
    return { items: hits, nextCursor: null };
  },
};

const filePort = {
  async upload(input: { filename: string; mimeType: string; body: Uint8Array }): Promise<FileObject> {
    return { id: 'FILE-001', storageKey: 'local/001', filename: input.filename, mimeType: input.mimeType, size: input.body.length };
  },
};

test('public-home concept-list editorial-cards public-proposals research-index navigation', () => {
  expect(ConceptList({ locale: 'id' })).toBeTruthy();
  expect(ConceptDetailShell({ id: 'CONCEPT-001', locale: 'ar' })).toBeTruthy();
  expect(EditorialCards()).toBeTruthy();
  expect(PublicProposals()).toBeTruthy();
  expect(ResearchIndex()).toBeTruthy();
  expect(buildLocalizedPath('en', '/research')).toBe('/en/research');
});

test('concept-detail-shell concept-metadata concept-relationships concept-sources concept-revisions', () => {
  const concept = localizedConcept(publicConcepts[0], 'ar');
  expect(concept.label).toBe('المعرفة');
  expect(concept.relationships.length).toBeGreaterThan(0);
  expect(concept.sources.length).toBeGreaterThan(0);
  expect(concept.revisions.length).toBeGreaterThan(0);
});

test('search-ui', async () => {
  const results = await searchWithPort({ search: searchPort, locale: 'id', query: 'knowledge' });
  expect(results).toEqual([{ id: 'HIT-001', title: 'knowledge in id', type: 'concept' }]);
});

test('upload-ui', async () => {
  const result = await uploadWithPort({ files: filePort as never, filename: 'note.txt', body: new Uint8Array([1, 2, 3]) });
  expect(result.filename).toBe('note.txt');
  expect(result.size).toBe(3);
});

