import { describe, expect, test } from 'bun:test';
import {
  cslToBibTeX,
  bibTeXToCSL,
  validateCSL,
  validateBibTeX,
} from './convert';
import type { CSLData, BibTeXData } from './types';

describe('CSL-JSON <-> BibTeX conversion', () => {
  const sampleCSL: CSLData = {
    items: [
      {
        id: 'smith2023quantum',
        type: 'article',
        title: 'Quantum Computing in Practice',
        author: [
          { given: 'John', family: 'Smith' },
          { given: 'Jane', family: 'Doe' },
        ],
        DOI: '10.1000/182',
        URL: 'https://example.com/paper',
        ISSN: '1234-5678',
        volume: '15',
        issue: '3',
        page: '45-67',
        'container-title': 'Journal of Quantum Studies',
        issued: { 'date-parts': [[2023, 6, 15]] },
        accessed: { 'date-parts': [[2024, 1, 10]] },
        abstract: 'A comprehensive study of quantum algorithms.',
        keyword: 'quantum computing, algorithms',
        language: 'en',
      },
      {
        id: 'knuth1984texbook',
        type: 'book',
        title: 'The TeXbook',
        author: [{ family: 'Knuth', given: 'Donald E.' }],
        publisher: 'Addison-Wesley',
        'publisher-place': 'Reading, Massachusetts',
        ISBN: '0201134489',
        issued: { 'date-parts': [[1984]] },
        edition: '20th anniversary edition',
      },
      {
        id: 'arxiv2024ml',
        type: 'manuscript',
        title: 'Machine Learning for Scientific Discovery',
        author: [{ given: 'Alice', family: 'Researcher' }],
        arXiv: '2401.12345',
        URL: 'https://arxiv.org/abs/2401.12345',
        submitted: { 'date-parts': [[2024, 1, 15]] },
      },
    ],
  };

  const sampleBibTeX: BibTeXData = {
    entries: [
      {
        type: 'article',
        key: 'smith2023quantum',
        fields: {
          title: 'Quantum Computing in Practice',
          author: 'John Smith and Jane Doe',
          doi: '10.1000/182',
          url: 'https://example.com/paper',
          issn: '1234-5678',
          volume: '15',
          number: '3',
          pages: '45-67',
          journal: 'Journal of Quantum Studies',
          year: '2023',
          urldate: '2024',
          abstract: 'A comprehensive study of quantum algorithms.',
          keywords: 'quantum computing, algorithms',
          language: 'en',
        },
      },
      {
        type: 'book',
        key: 'knuth1984texbook',
        fields: {
          title: 'The TeXbook',
          author: 'Donald E. Knuth',
          publisher: 'Addison-Wesley',
          address: 'Reading, Massachusetts',
          isbn: '0201134489',
          year: '1984',
          edition: '20th anniversary edition',
        },
      },
      {
        type: 'misc',
        key: 'arxiv2024ml',
        fields: {
          title: 'Machine Learning for Scientific Discovery',
          author: 'Alice Researcher',
          eprint: '2401.12345',
          url: 'https://arxiv.org/abs/2401.12345',
        },
      },
    ],
  };

  test('cslToBibTeX converts article with all fields', () => {
    const bib = cslToBibTeX(sampleCSL);
    expect(bib.entries).toHaveLength(3);

    const article = bib.entries[0]!;
    expect(article.type).toBe('article');
    expect(article.key).toBe('smith2023quantum');
    expect(article.fields.title).toBe('Quantum Computing in Practice');
    expect(article.fields.author).toBe('John Smith and Jane Doe');
    expect(article.fields.doi).toBe('10.1000/182');
    expect(article.fields.url).toBe('https://example.com/paper');
    expect(article.fields.issn).toBe('1234-5678');
    expect(article.fields.volume).toBe('15');
    expect(article.fields.number).toBe('3');
    expect(article.fields.pages).toBe('45-67');
    expect(article.fields.journal).toBe('Journal of Quantum Studies');
    expect(article.fields.year).toBe('2023');
    expect(article.fields.urldate).toBe('2024');
    expect(article.fields.abstract).toBe('A comprehensive study of quantum algorithms.');
    expect(article.fields.keywords).toBe('quantum computing, algorithms');
    expect(article.fields.language).toBe('en');
  });

  test('cslToBibTeX converts book with publisher and address', () => {
    const bib = cslToBibTeX(sampleCSL);
    const book = bib.entries[1]!;
    expect(book.type).toBe('book');
    expect(book.key).toBe('knuth1984texbook');
    expect(book.fields.title).toBe('The TeXbook');
    expect(book.fields.author).toBe('Donald E. Knuth');
    expect(book.fields.publisher).toBe('Addison-Wesley');
    expect(book.fields.address).toBe('Reading, Massachusetts');
    expect(book.fields.isbn).toBe('0201134489');
    expect(book.fields.year).toBe('1984');
    expect(book.fields.edition).toBe('20th anniversary edition');
  });

  test('cslToBibTeX converts arXiv manuscript', () => {
    const bib = cslToBibTeX(sampleCSL);
    const manuscript = bib.entries[2]!;
    expect(manuscript.type).toBe('misc');
    expect(manuscript.key).toBe('arxiv2024ml');
    expect(manuscript.fields.title).toBe('Machine Learning for Scientific Discovery');
    expect(manuscript.fields.author).toBe('Alice Researcher');
    expect(manuscript.fields.eprint).toBe('2401.12345');
    expect(manuscript.fields.url).toBe('https://arxiv.org/abs/2401.12345');
  });

  test('bibTeXToCSL converts article back', () => {
    const csl = bibTeXToCSL(sampleBibTeX);
    expect(csl.items).toHaveLength(3);

    const article = csl.items[0]!;
    expect(article.id).toBe('smith2023quantum');
    expect(article.type).toBe('article');
    expect(article.title).toBe('Quantum Computing in Practice');
    expect(article.author).toHaveLength(2);
    expect(article.author![0]!.given).toBe('John');
    expect(article.author![0]!.family).toBe('Smith');
    expect(article.author![1]!.given).toBe('Jane');
    expect(article.author![1]!.family).toBe('Doe');
    expect(article.DOI).toBe('10.1000/182');
    expect(article.URL).toBe('https://example.com/paper');
    expect(article.ISSN).toBe('1234-5678');
    expect(article.volume).toBe('15');
    expect(article.issue).toBe('3');
    expect(article.page).toBe('45-67');
    expect(article['container-title']).toBe('Journal of Quantum Studies');
    expect(article.issued).toEqual({ 'date-parts': [[2023]] });
    expect(article.accessed).toEqual({ 'date-parts': [[2024]] });
    expect(article.abstract).toBe('A comprehensive study of quantum algorithms.');
    expect(article.keyword).toBe('quantum computing, algorithms');
    expect(article.language).toBe('en');
  });

  test('bibTeXToCSL converts book back', () => {
    const csl = bibTeXToCSL(sampleBibTeX);
    const book = csl.items[1]!;
    expect(book.type).toBe('book');
    expect(book.title).toBe('The TeXbook');
    expect(book.author).toHaveLength(1);
    expect(book.author![0]!.family).toBe('Knuth');
    expect(book.author![0]!.given).toBe('Donald E.');
    expect(book.publisher).toBe('Addison-Wesley');
    expect(book['publisher-place']).toBe('Reading, Massachusetts');
    expect(book.ISBN).toBe('0201134489');
    expect(book.issued).toEqual({ 'date-parts': [[1984]] });
    expect(book.edition).toBe('20th anniversary edition');
  });

  test('bibTeXToCSL converts arXiv misc back to manuscript', () => {
    const csl = bibTeXToCSL(sampleBibTeX);
    const manuscript = csl.items[2]!;
    expect(manuscript.type).toBe('manuscript');
    expect(manuscript.title).toBe('Machine Learning for Scientific Discovery');
    expect(manuscript.author).toHaveLength(1);
    expect(manuscript.arXiv).toBe('2401.12345');
    expect(manuscript.URL).toBe('https://arxiv.org/abs/2401.12345');
  });

  test('round-trip CSL -> BibTeX -> CSL preserves key fields', () => {
    const bib = cslToBibTeX(sampleCSL);
    const csl = bibTeXToCSL(bib);

    expect(csl.items).toHaveLength(3);
    expect(csl.items[0]!.id).toBe('smith2023quantum');
    expect(csl.items[0]!.title).toBe('Quantum Computing in Practice');
    expect(csl.items[0]!.DOI).toBe('10.1000/182');
    expect(csl.items[0]!.arXiv).toBeUndefined();
    expect(csl.items[2]!.arXiv).toBe('2401.12345');
  });

  test('round-trip BibTeX -> CSL -> BibTeX preserves key fields', () => {
    const csl = bibTeXToCSL(sampleBibTeX);
    const bib = cslToBibTeX(csl);

    expect(bib.entries).toHaveLength(3);
    expect(bib.entries[0]!.key).toBe('smith2023quantum');
    expect(bib.entries[0]!.fields.title).toBe('Quantum Computing in Practice');
    expect(bib.entries[0]!.fields.doi).toBe('10.1000/182');
    expect(bib.entries[2]!.fields.eprint).toBe('2401.12345');
  });

  test('validateCSL passes for valid CSL', () => {
    const result = validateCSL(sampleCSL);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test('validateCSL fails for missing id', () => {
    const invalidCSL: CSLData = {
      items: [{ type: 'article', title: 'Test' } as any],
    };
    const result = validateCSL(invalidCSL);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('id'))).toBe(true);
  });

  test('validateCSL fails for missing type', () => {
    const invalidCSL: CSLData = {
      items: [{ id: 'test', title: 'Test' } as any],
    };
    const result = validateCSL(invalidCSL);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('type'))).toBe(true);
  });

  test('validateCSL warns for missing title', () => {
    const invalidCSL: CSLData = {
      items: [{ id: 'test', type: 'article' } as any],
    };
    const result = validateCSL(invalidCSL);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('title'))).toBe(true);
  });

  test('validateBibTeX passes for valid BibTeX', () => {
    const result = validateBibTeX(sampleBibTeX);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test('validateBibTeX fails for missing type', () => {
    const invalidBib: BibTeXData = {
      entries: [{ key: 'test', fields: {} } as any],
    };
    const result = validateBibTeX(invalidBib);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('type'))).toBe(true);
  });

  test('validateBibTeX fails for missing key', () => {
    const invalidBib: BibTeXData = {
      entries: [{ type: 'article', fields: {} } as any],
    };
    const result = validateBibTeX(invalidBib);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('key'))).toBe(true);
  });

  test('BibTeX escaping handles special characters', () => {
    const csl: CSLData = {
      items: [{
        id: 'test',
        type: 'article',
        title: 'Test {special} characters & more #1',
        author: [{ family: 'Smith', given: 'John & Jane' }],
      }],
    };
    const bib = cslToBibTeX(csl);
    expect(bib.entries[0]!.fields.title).toContain('\\{special\\}');
    expect(bib.entries[0]!.fields.title).toContain('\\&');
    expect(bib.entries[0]!.fields.title).toContain('\\#');
    expect(bib.entries[0]!.fields.author).toContain('\\&');
  });

  test('BibTeX unescaping restores special characters', () => {
    const bib: BibTeXData = {
      entries: [{
        type: 'article',
        key: 'test',
        fields: {
          title: 'Test \\{special\\} characters \\& more \\#1',
          author: 'Smith \\& Jones',
        },
      }],
    };
    const csl = bibTeXToCSL(bib);
    expect(csl.items[0]!.title).toBe('Test {special} characters & more #1');
    // Author "Smith \& Jones" becomes "Smith & Jones" (no comma, no " and ")
    // Parser treats last space-separated token as family name
    expect(csl.items[0]!.author![0]!.given).toBe('Smith &');
    expect(csl.items[0]!.author![0]!.family).toBe('Jones');
  });

  test('CSL date-parts with partial dates', () => {
    const csl: CSLData = {
      items: [{
        id: 'test',
        type: 'article',
        title: 'Partial Date',
        issued: { 'date-parts': [[2023, 6]] },
      }],
    };
    const bib = cslToBibTeX(csl);
    expect(bib.entries[0]!.fields.year).toBe('2023');
  });

  test('unknown CSL type maps to misc', () => {
    const csl: CSLData = {
      items: [{
        id: 'test',
        type: 'unknown-type' as any,
        title: 'Unknown Type Test',
      }],
    };
    const bib = cslToBibTeX(csl);
    expect(bib.entries[0]!.type).toBe('misc');
  });

  test('unknown BibTeX type maps to webpage', () => {
    const bib: BibTeXData = {
      entries: [{
        type: 'unknown-bib-type',
        key: 'test',
        fields: { title: 'Unknown BibTeX Type' },
      }],
    };
    const csl = bibTeXToCSL(bib);
    expect(csl.items[0]!.type).toBe('webpage');
  });
});