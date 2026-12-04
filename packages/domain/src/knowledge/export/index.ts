import { renderHtmlDocument } from './html';
import { renderMarkdown } from './markdown';
import type { ExportDocumentMeta, ProseMirrorDoc } from './types';

export * from './types';
export { escapeHtml, safeHref, safeSrc, renderHtmlBody, renderHtml, renderHtmlDocument } from './html';
export { renderMarkdown } from './markdown';
export { renderPlain } from './plain';
// EPUB ZIP packaging uses node:zlib and is intentionally not re-exported here:
// this barrel is also bundled by the browser app. API-side code may import it
// from './knowledge/export/epub' directly when needed.

/**
 * Export formats supported by the API. PDF is intentionally absent: the
 * Stored documents are multilingual (including Arabic/RTL) and a
 * dependency-free PDF renderer cannot shape those scripts honestly.
 */
export type ExportFormat = 'md' | 'html';

/** Render a stored document into the requested export format. */
export function renderDocument(
  doc: ProseMirrorDoc,
  format: ExportFormat,
  meta: ExportDocumentMeta,
): string {
  switch (format) {
    case 'md':
      return renderMarkdown(doc);
    case 'html':
      return renderHtmlDocument(doc, meta);
    default:
      throw new Error(`UNSUPPORTED_EXPORT_FORMAT: ${String(format)}`);
  }
}
