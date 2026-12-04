import { escapeHtml, renderHtmlBody } from './html';
import type { ExportDocumentMeta, ProseMirrorNode } from './types';
import { createZip } from './zip';

// Fixed modification timestamp keeps EPUB output byte-deterministic.
const MODIFIED = '2026-01-01T00:00:00Z';

function xhtmlDocument(title: string, locale: string, body: string): string {
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<!DOCTYPE html>',
    `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${escapeHtml(locale)}" dir="${dir}">`,
    '<head>',
    '<meta charset="utf-8"/>',
    `<title>${escapeHtml(title)}</title>`,
    '</head>',
    `<body>${body}</body>`,
    '</html>',
    '',
  ].join('\n');
}

function renderNav(meta: ExportDocumentMeta): string {
  const title = escapeHtml(meta.title);
  const body = [
    '<nav epub:type="toc" id="toc">',
    `<h1>${title}</h1>`,
    '<ol>',
    `<li><a href="chapter.xhtml">${title}</a></li>`,
    '</ol>',
    '</nav>',
  ].join('\n');
  return xhtmlDocument(meta.title, meta.locale, body);
}

function renderContainer(): string {
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">',
    '<rootfiles>',
    '<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>',
    '</rootfiles>',
    '</container>',
    '',
  ].join('\n');
}

function renderPackage(meta: ExportDocumentMeta): string {
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="pub-id">',
    '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">',
    `<dc:identifier id="pub-id">${escapeHtml(meta.identifier)}</dc:identifier>`,
    `<dc:title>${escapeHtml(meta.title)}</dc:title>`,
    `<dc:language>${escapeHtml(meta.locale)}</dc:language>`,
    `<meta property="dcterms:modified">${MODIFIED}</meta>`,
    '</metadata>',
    '<manifest>',
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
    '<item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>',
    '</manifest>',
    '<spine>',
    '<itemref idref="chapter"/>',
    '</spine>',
    '</package>',
    '',
  ].join('\n');
}

/**
 * Render an EPUB 3 archive. The `mimetype` entry is first and stored
 * uncompressed as required by the OCF specification.
 */
export function renderEpub(doc: ProseMirrorNode, meta: ExportDocumentMeta): Uint8Array {
  const chapter = xhtmlDocument(meta.title, meta.locale, renderHtmlBody(doc));
  return createZip([
    { name: 'mimetype', data: 'application/epub+zip', compress: false },
    { name: 'META-INF/container.xml', data: renderContainer() },
    { name: 'OEBPS/content.opf', data: renderPackage(meta) },
    { name: 'OEBPS/nav.xhtml', data: renderNav(meta) },
    { name: 'OEBPS/chapter.xhtml', data: chapter },
  ]);
}
