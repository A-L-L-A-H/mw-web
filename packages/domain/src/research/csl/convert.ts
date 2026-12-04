import type { CSLItem, CSLData, CSLName, CSLDate, CSLType, BibTeXEntry, BibTeXData } from './types';

const CSL_TO_BIBTEX_TYPE: Record<string, string> = {
  'article': 'article',
  'book': 'book',
  'chapter': 'incollection',
  'paper-conference': 'inproceedings',
  'report': 'techreport',
  'thesis': 'phdthesis',
  'manuscript': 'misc',
  'webpage': 'misc',
  'post-weblog': 'misc',
  'dataset': 'misc',
  'software': 'misc',
  'patent': 'misc',
  'standard': 'misc',
};

const BIBTEX_TO_CSL_TYPE: Record<string, string> = {
  'article': 'article',
  'book': 'book',
  'incollection': 'chapter',
  'inproceedings': 'paper-conference',
  'techreport': 'report',
  'phdthesis': 'thesis',
  'mastersthesis': 'thesis',
  'unpublished': 'manuscript',
  'misc': 'manuscript',
};

function formatName(name: CSLName): string {
  if (name.literal) return name.literal;
  const parts: string[] = [];
  if (name['non-dropping-particle']) parts.push(name['non-dropping-particle']);
  if (name['dropping-particle']) parts.push(name['dropping-particle']);
  if (name.given) parts.push(name.given);
  if (name.family) parts.push(name.family);
  if (name.suffix) parts.push(name.suffix);
  return parts.join(' ').trim();
}

function formatNames(names: readonly CSLName[]): string {
  return names.map(formatName).join(' and ');
}

function parseNames(input: string): CSLName[] {
  const names: CSLName[] = [];
  for (const name of input.split(' and ')) {
    const trimmed = name.trim();
    if (!trimmed) continue;
    const commaIdx = trimmed.indexOf(',');
    if (commaIdx >= 0) {
      const family = trimmed.slice(0, commaIdx).trim();
      const given = trimmed.slice(commaIdx + 1).trim();
      names.push({ ...(family ? { family } : {}), ...(given ? { given } : {}) });
    } else {
      const parts = trimmed.split(' ');
      const family = parts[parts.length - 1];
      const given = parts.slice(0, -1).join(' ');
      names.push({ ...(family ? { family } : {}), ...(given ? { given } : {}) });
    }
  }
  return names;
}

function escapeBibTeX(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/{/g, '\\{')
    .replace(/}/g, '\\}')
    .replace(/"/g, '\\"')
    .replace(/#/g, '\\#')
    .replace(/%/g, '\\%')
    .replace(/&/g, '\\&')
    .replace(/_/g, '\\_')
    .replace(/\^/g, '\\^{}')
    .replace(/~/g, '\\~{}')
    .replace(/\$/g, '\\$');
}

function unescapeBibTeX(value: string): string {
  return value
    .replace(/\\"/g, '"')
    .replace(/\\{/g, '{')
    .replace(/\\}/g, '}')
    .replace(/\\#/g, '#')
    .replace(/\\%/g, '%')
    .replace(/\\&/g, '&')
    .replace(/\\_/g, '_')
    .replace(/\\\^{}/g, '^')
    .replace(/\\~{}/g, '~')
    .replace(/\\\$/g, '$')
    .replace(/\\\\/g, '\\');
}

function setField(fields: Record<string, string>, key: string, value: string | undefined): void {
  if (value !== undefined && value !== '') fields[key] = value;
}

function dateYear(date: CSLDate | undefined): string | undefined {
  const year = date?.['date-parts']?.[0]?.[0];
  return year === undefined ? undefined : String(year);
}

function cslItemToBibTeX(item: CSLItem, index: number): BibTeXEntry {
  const fields: Record<string, string> = {};
  setField(fields, 'title', item.title ? escapeBibTeX(item.title) : undefined);
  setField(fields, 'author', item.author?.length ? escapeBibTeX(formatNames(item.author)) : undefined);
  setField(fields, 'editor', item.editor?.length ? escapeBibTeX(formatNames(item.editor)) : undefined);
  setField(fields, 'doi', item.DOI);
  setField(fields, 'url', item.URL);
  setField(fields, 'isbn', item.ISBN);
  setField(fields, 'issn', item.ISSN);
  setField(fields, 'eprint', item.arXiv);
  setField(fields, 'publisher', item.publisher ? escapeBibTeX(item.publisher) : undefined);
  setField(fields, 'address', item['publisher-place'] ? escapeBibTeX(item['publisher-place']) : undefined);
  setField(fields, 'volume', item.volume);
  setField(fields, 'number', item.issue);
  setField(fields, 'pages', item.page ?? item['page-first']);
  setField(fields, 'journal', item['container-title'] ? escapeBibTeX(item['container-title']) : undefined);
  setField(fields, 'booktitle', item['collection-title'] ? escapeBibTeX(item['collection-title']) : undefined);
  setField(fields, 'note', item.note ? escapeBibTeX(item.note) : undefined);
  setField(fields, 'abstract', item.abstract ? escapeBibTeX(item.abstract) : undefined);
  setField(fields, 'keywords', item.keyword ? escapeBibTeX(item.keyword) : undefined);
  setField(fields, 'language', item.language);
  setField(fields, 'edition', item.edition);
  setField(fields, 'numpages', item['number-of-pages']);

  const issued = item.issued ?? item['published-online'] ?? item['published-print'];
  setField(fields, 'year', dateYear(issued));
  setField(fields, 'urldate', dateYear(item.accessed));

  return { type: CSL_TO_BIBTEX_TYPE[item.type] ?? 'misc', key: item.id || `ref${index}`, fields };
}

export function cslToBibTeX(csl: CSLData): BibTeXData {
  return { entries: csl.items.map(cslItemToBibTeX) };
}

function bibEntryToCSL(entry: BibTeXEntry): CSLItem {
  const fields = entry.fields;
  const item: CSLItem = {
    id: entry.key,
    type: (BIBTEX_TO_CSL_TYPE[entry.type] ?? 'webpage') as CSLType,
    ...(fields.title ? { title: unescapeBibTeX(fields.title) } : {}),
    ...(fields.author ? { author: parseNames(unescapeBibTeX(fields.author)) } : {}),
    ...(fields.editor ? { editor: parseNames(unescapeBibTeX(fields.editor)) } : {}),
    ...(fields.doi ? { DOI: fields.doi } : {}),
    ...(fields.url ? { URL: fields.url } : {}),
    ...(fields.isbn ? { ISBN: fields.isbn } : {}),
    ...(fields.issn ? { ISSN: fields.issn } : {}),
    ...(fields.eprint ? { arXiv: fields.eprint } : {}),
    ...(fields.publisher ? { publisher: unescapeBibTeX(fields.publisher) } : {}),
    ...(fields.address ? { 'publisher-place': unescapeBibTeX(fields.address) } : {}),
    ...(fields.volume ? { volume: fields.volume } : {}),
    ...(fields.number ? { issue: fields.number } : {}),
    ...(fields.pages ? { page: fields.pages } : {}),
    ...(fields.journal ? { 'container-title': unescapeBibTeX(fields.journal) } : {}),
    ...(fields.booktitle ? { 'collection-title': unescapeBibTeX(fields.booktitle) } : {}),
    ...(fields.note ? { note: unescapeBibTeX(fields.note) } : {}),
    ...(fields.abstract ? { abstract: unescapeBibTeX(fields.abstract) } : {}),
    ...(fields.keywords ? { keyword: unescapeBibTeX(fields.keywords) } : {}),
    ...(fields.language ? { language: fields.language } : {}),
    ...(fields.edition ? { edition: fields.edition } : {}),
    ...(fields.numpages ? { 'number-of-pages': fields.numpages } : {}),
    ...(fields.year ? { issued: { 'date-parts': [[Number(fields.year)]] } } : {}),
    ...(fields.urldate ? { accessed: { 'date-parts': [[Number(fields.urldate)]] } } : {}),
  };
  return item;
}

export function bibTeXToCSL(bib: BibTeXData): CSLData {
  return { items: bib.entries.map(bibEntryToCSL) };
}

export function validateCSL(csl: CSLData): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!Array.isArray(csl.items)) {
    return { valid: false, errors: ['CSL data must have an items array'] };
  }
  for (let i = 0; i < csl.items.length; i++) {
    const item = csl.items[i]!;
    if (!item.id) errors.push(`Item ${i}: missing required field 'id'`);
    if (!item.type) errors.push(`Item ${i} (${item.id}): missing required field 'type'`);
    if (!item.title) errors.push(`Item ${i} (${item.id}): missing recommended field 'title'`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateBibTeX(bib: BibTeXData): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!Array.isArray(bib.entries)) {
    return { valid: false, errors: ['BibTeX data must have an entries array'] };
  }
  for (let i = 0; i < bib.entries.length; i++) {
    const entry = bib.entries[i]!;
    if (!entry.type) errors.push(`Entry ${i}: missing required field 'type'`);
    if (!entry.key) errors.push(`Entry ${i}: missing required field 'key'`);
    if (!entry.fields) errors.push(`Entry ${i} (${entry.key}): missing fields object`);
  }
  return { valid: errors.length === 0, errors };
}