import { nodeText, type ExportDocumentMeta, type ProseMirrorNode } from './types';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const SAFE_LINK_URL = /^(https?:\/\/|mailto:|\/|\.{1,2}\/|#)/i;
const SAFE_IMAGE_URL = /^(https?:\/\/|\/|\.{1,2}\/)/i;

/** Allowlist a link target: http(s), mailto, or a relative/anchor URL. */
export function safeHref(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || !SAFE_LINK_URL.test(trimmed)) return null;
  return trimmed;
}

/** Allowlist an image source: http(s) or a relative URL. */
export function safeSrc(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || !SAFE_IMAGE_URL.test(trimmed)) return null;
  return trimmed;
}

function renderMarks(text: string, marks: ProseMirrorNode['marks']): string {
  let out = escapeHtml(text);
  for (const mark of marks ?? []) {
    switch (mark.type) {
      case 'bold':
        out = `<strong>${out}</strong>`;
        break;
      case 'italic':
        out = `<em>${out}</em>`;
        break;
      case 'strike':
        out = `<del>${out}</del>`;
        break;
      case 'code':
        out = `<code>${out}</code>`;
        break;
      case 'link': {
        const href = safeHref(mark.attrs?.href);
        if (href) out = `<a href="${escapeHtml(href)}">${out}</a>`;
        break;
      }
      default:
        // Unknown marks do not alter the output.
        break;
    }
  }
  return out;
}

function renderImage(node: ProseMirrorNode): string {
  const src = safeSrc(node.attrs?.src);
  const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt : '';
  if (!src) return `<img src="" alt="${escapeHtml(alt)}">`;
  const title = typeof node.attrs?.title === 'string' && node.attrs.title ? ` title="${escapeHtml(node.attrs.title)}"` : '';
  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${title}>`;
}

function renderInline(nodes: readonly ProseMirrorNode[] | undefined): string {
  if (!nodes) return '';
  return nodes
    .map((node) => {
      if (node.type === 'hardBreak') return '<br>';
      if (node.type === 'text') return renderMarks(node.text ?? '', node.marks);
      if (node.type === 'image') return renderImage(node);
      return renderInline(node.content);
    })
    .join('');
}

function renderListItemChildren(node: ProseMirrorNode): string {
  return (node.content ?? [])
    .map((child) => {
      if (child.type === 'paragraph') {
        return `<p>${renderInline(child.content)}</p>`;
      }
      return renderBlock(child);
    })
    .join('');
}

function renderBlock(node: ProseMirrorNode): string {
  switch (node.type) {
    case 'paragraph':
      return `<p>${renderInline(node.content)}</p>`;
    case 'heading': {
      const raw = Number(node.attrs?.level ?? 1);
      const level = Number.isFinite(raw) ? Math.min(6, Math.max(1, Math.trunc(raw))) : 1;
      return `<h${level}>${renderInline(node.content)}</h${level}>`;
    }
    case 'bulletList':
      return `<ul>${(node.content ?? []).map(renderBlock).join('')}</ul>`;
    case 'orderedList': {
      const start = Number(node.attrs?.start ?? 1);
      const startAttr = Number.isFinite(start) && start !== 1 ? ` start="${start}"` : '';
      return `<ol${startAttr}>${(node.content ?? []).map(renderBlock).join('')}</ol>`;
    }
    case 'taskList':
      return `<ul class="task-list">${(node.content ?? []).map(renderBlock).join('')}</ul>`;
    case 'listItem':
      return `<li>${renderListItemChildren(node)}</li>`;
    case 'taskItem': {
      const checked = node.attrs?.checked === true ? ' checked' : '';
      return `<li class="task-item"><input type="checkbox" disabled${checked}> ${renderListItemChildren(node)}</li>`;
    }
    case 'blockquote':
      return `<blockquote>${(node.content ?? []).map(renderBlock).join('')}</blockquote>`;
    case 'codeBlock': {
      const language = typeof node.attrs?.language === 'string' ? node.attrs.language.trim() : '';
      const cls = language ? ` class="language-${escapeHtml(language)}"` : '';
      return `<pre><code${cls}>${escapeHtml(nodeText(node))}</code></pre>`;
    }
    case 'horizontalRule':
      return '<hr>';
    case 'table':
      return `<table>${(node.content ?? []).map(renderBlock).join('')}</table>`;
    case 'tableRow':
      return `<tr>${(node.content ?? []).map(renderBlock).join('')}</tr>`;
    case 'tableHeader':
      return `<th>${renderListItemChildren(node)}</th>`;
    case 'tableCell':
      return `<td>${renderListItemChildren(node)}</td>`;
    case 'image':
      return renderImage(node);
    default:
      // Unknown block nodes render their children; leaf text renders escaped.
      return node.content ? node.content.map(renderBlock).join('') : escapeHtml(node.text ?? '');
  }
}

/** Render the document body as an HTML fragment. */
export function renderHtmlBody(doc: ProseMirrorNode): string {
  return (doc.content ?? []).map(renderBlock).join('\n');
}

/** Render the document body as an HTML fragment with a uniform two-argument API. */
export function renderHtml(doc: ProseMirrorNode, _meta?: ExportDocumentMeta): string {
  void _meta;
  return renderHtmlBody(doc);
}

/** Render a complete standalone HTML5 document. */
export function renderHtmlDocument(doc: ProseMirrorNode, meta: ExportDocumentMeta): string {
  const dir = meta.locale === 'ar' ? 'rtl' : 'ltr';
  return [
    '<!doctype html>',
    `<html lang="${escapeHtml(meta.locale)}" dir="${dir}">`,
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="generator" content="Moonwitness">',
    `<title>${escapeHtml(meta.title)}</title>`,
    '</head>',
    '<body>',
    '<article>',
    renderHtmlBody(doc),
    '</article>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}
