import { safeHref, safeSrc } from './html';
import { nodeText, type ExportDocumentMeta, type ProseMirrorNode } from './types';

function escapeMarkdownText(text: string): string {
  return text.replace(/([\\`*_[\]<>])/g, '\\$1');
}

function renderMarks(text: string, marks: ProseMirrorNode['marks']): string {
  let out = escapeMarkdownText(text);
  for (const mark of marks ?? []) {
    switch (mark.type) {
      case 'code':
        out = `\`${text.replace(/`/g, '\\`')}\``;
        break;
      case 'bold':
        out = `**${out}**`;
        break;
      case 'italic':
        out = `*${out}*`;
        break;
      case 'strike':
        out = `~~${out}~~`;
        break;
      case 'link': {
        const href = safeHref(mark.attrs?.href);
        if (href) out = `[${out}](${href})`;
        break;
      }
      default:
        // Unknown marks do not alter the output.
        break;
    }
  }
  return out;
}

function renderInline(nodes: readonly ProseMirrorNode[] | undefined): string {
  if (!nodes) return '';
  return nodes
    .map((node) => {
      if (node.type === 'hardBreak') return '  \n';
      if (node.type === 'text') return renderMarks(node.text ?? '', node.marks);
      if (node.type === 'image') {
        const src = safeSrc(node.attrs?.src);
        const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt : '';
        return src ? `![${escapeMarkdownText(alt)}](${src})` : escapeMarkdownText(alt);
      }
      return renderInline(node.content);
    })
    .join('');
}

function indentLines(text: string, prefix: string): string {
  return text
    .split('\n')
    .map((line) => (line ? `${prefix}${line}` : line))
    .join('\n');
}

function renderListItemBody(node: ProseMirrorNode): string {
  return (node.content ?? [])
    .map((child) => (child.type === 'paragraph' ? renderInline(child.content) : renderBlock(child)))
    .join('\n')
    .trimEnd();
}

function renderBlock(node: ProseMirrorNode): string {
  switch (node.type) {
    case 'paragraph':
      return renderInline(node.content);
    case 'heading': {
      const raw = Number(node.attrs?.level ?? 1);
      const level = Number.isFinite(raw) ? Math.min(6, Math.max(1, Math.trunc(raw))) : 1;
      return `${'#'.repeat(level)} ${renderInline(node.content)}`;
    }
    case 'bulletList':
      return (node.content ?? [])
        .map((item) => indentLines(`- ${renderListItemBody(item)}`, '  '))
        .join('\n');
    case 'orderedList': {
      const start = Number(node.attrs?.start ?? 1);
      const first = Number.isFinite(start) ? start : 1;
      return (node.content ?? [])
        .map((item, index) => indentLines(`${first + index}. ${renderListItemBody(item)}`, '   '))
        .join('\n');
    }
    case 'taskList':
      return (node.content ?? [])
        .map((item) => {
          const checked = item.attrs?.checked === true ? 'x' : ' ';
          return indentLines(`- [${checked}] ${renderListItemBody(item)}`, '  ');
        })
        .join('\n');
    case 'listItem':
    case 'taskItem':
      return renderListItemBody(node);
    case 'blockquote':
      return (node.content ?? [])
        .map(renderBlock)
        .join('\n\n')
        .split('\n')
        .map((line) => (line ? `> ${line}` : '>'))
        .join('\n');
    case 'codeBlock': {
      const language = typeof node.attrs?.language === 'string' ? node.attrs.language.trim() : '';
      return `\`\`\`${language}\n${nodeText(node)}\n\`\`\``;
    }
    case 'horizontalRule':
      return '---';
    case 'table':
      return renderTable(node);
    case 'tableRow':
    case 'tableCell':
    case 'tableHeader':
      return renderListItemBody(node);
    case 'image': {
      const src = safeSrc(node.attrs?.src);
      const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt : '';
      return src ? `![${escapeMarkdownText(alt)}](${src})` : escapeMarkdownText(alt);
    }
    default:
      // Unknown block nodes render their children; leaf text renders escaped.
      return node.content ? node.content.map(renderBlock).join('\n\n') : escapeMarkdownText(node.text ?? '');
  }
}

function tableCellText(node: ProseMirrorNode): string {
  return renderListItemBody(node).replace(/\n+/g, ' ').replace(/\|/g, '\\|');
}

function renderTable(node: ProseMirrorNode): string {
  const rows = node.content ?? [];
  if (rows.length === 0) return '';
  const lines: string[] = [];
  rows.forEach((row, index) => {
    const cells = (row.content ?? []).map(tableCellText);
    lines.push(`| ${cells.join(' | ')} |`);
    if (index === 0) {
      lines.push(`| ${cells.map(() => '---').join(' | ')} |`);
    }
  });
  return lines.join('\n');
}

/** Render the document as GitHub-flavoured Markdown. */
export function renderMarkdown(doc: ProseMirrorNode, _meta?: ExportDocumentMeta): string {
  void _meta;
  const body = (doc.content ?? [])
    .map(renderBlock)
    .filter((block) => block.trim().length > 0)
    .join('\n\n');
  return body ? `${body}\n` : '';
}
