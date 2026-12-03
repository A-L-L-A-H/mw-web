/**
 * CSL-JSON (Citation Style Language) types for research citations.
 * Based on CSL 1.0.2 specification: https://citeproc-js.readthedocs.io/en/latest/csl-json/markup.html
 * Also supports minimal BibTeX field mapping.
 */

export type CSLType =
  | 'article'
  | 'book'
  | 'chapter'
  | 'paper-conference'
  | 'entry-dictionary'
  | 'entry-encyclopedia'
  | 'report'
  | 'thesis'
  | 'manuscript'
  | 'webpage'
  | 'post'
  | 'post-weblog'
  | 'forum'
  | 'personal_communication'
  | 'dataset'
  | 'software'
  | 'legal_case'
  | 'legislation'
  | 'map'
  | 'motion_picture'
  | 'musical_score'
  | 'pamphlet'
  | 'patent'
  | 'speech'
  | 'standard'
  | 'interview'
  | 'broadcast'
  | 'review'
  | 'song';

export interface CSLName {
  readonly given?: string;
  readonly family?: string;
  readonly literal?: string;
  readonly suffix?: string;
  readonly 'dropping-particle'?: string;
  readonly 'non-dropping-particle'?: string;
  readonly 'particle'?: string;
}

export interface CSLDate {
  readonly 'date-parts'?: readonly (readonly number[])[];
  readonly literal?: string;
  readonly season?: string;
  readonly circa?: boolean;
}

export interface CSLItem {
  readonly id: string;
  readonly type: CSLType;
  readonly title?: string;
  readonly author?: readonly CSLName[];
  readonly editor?: readonly CSLName[];
  readonly translator?: readonly CSLName[];
  readonly recipient?: readonly CSLName[];
  readonly 'interviewer'?: readonly CSLName[];
  readonly 'composer'?: readonly CSLName[];
  readonly 'original-author'?: readonly CSLName[];
  readonly 'container-title'?: string;
  readonly 'container-title-short'?: string;
  readonly 'collection-title'?: string;
  readonly 'collection-number'?: string;
  readonly volume?: string;
  readonly issue?: string;
  readonly page?: string;
  readonly 'page-first'?: string;
  readonly DOI?: string;
  readonly URL?: string;
  readonly ISBN?: string;
  readonly ISSN?: string;
  readonly PMID?: string;
  readonly PMCID?: string;
  readonly arXiv?: string;
  readonly 'accessed'?: CSLDate;
  readonly issued?: CSLDate;
  readonly 'published-online'?: CSLDate;
  readonly 'published-print'?: CSLDate;
  readonly 'event-date'?: CSLDate;
  readonly 'submitted'?: CSLDate;
  readonly 'accepted'?: CSLDate;
  readonly language?: string;
  readonly note?: string;
  readonly abstract?: string;
  readonly keyword?: string;
  readonly 'short-title'?: string;
  readonly publisher?: string;
  readonly 'publisher-place'?: string;
  readonly edition?: string;
  readonly 'number-of-pages'?: string;
  readonly 'number-of-volumes'?: string;
  readonly 'chapter-number'?: string;
  readonly 'medium'?: string;
  readonly 'version'?: string;
  readonly 'archive'?: string;
  readonly 'archive-place'?: string;
  readonly 'archive_location'?: string;
  readonly 'call-number'?: string;
  readonly 'citation-number'?: number;
  readonly 'first-reference-note-number'?: number;
  readonly genre?: string;
  readonly 'references'?: string;
  readonly 'rights'?: string;
  readonly 'reviewed-author'?: string;
  readonly 'source'?: string;
  readonly status?: string;
  readonly 'title-short'?: string;
  readonly 'custom'?: Record<string, unknown>;
}

export interface CSLData {
  readonly items: readonly CSLItem[];
}

/**
 * Minimal BibTeX entry type for round-trip conversion.
 * BibTeX is less structured; we map common fields.
 */
export interface BibTeXEntry {
  readonly type: string;
  readonly key: string;
  readonly fields: Readonly<Record<string, string>>;
}

export interface BibTeXData {
  readonly entries: readonly BibTeXEntry[];
}