import { nodeText, type ExportDocumentMeta, type ProseMirrorNode } from './types';

function renderInline(nodes: readonly ProseMirrorNode[] | undefined): string {
  if (!nodes) return '';
  return nodes
    .map((node) => {
      if (node.type === 'hardBreak') return '\n';
      if (node.type === 'text') return node.text ?? '';
      if (node.type === 'image') {
        return typeof node.attrs?.alt === 'string' ? node.attrs.alt : '';
      }
      return renderInline(node.content);
    })
    .join('');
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
    case 'heading':
      return renderInline(node.content);
    case 'bulletList':
      return (node.content ?? []).map((item) => `- ${renderListItemBody(item)}`).join('\n');
    case 'orderedList': {
      const start = Number(node.attrs?.start ?? 1);
      const first = Number.isFinite(start) ? start : 1;
      return (node.content ?? []).map((item, index) => `${first + index}. ${renderListItemBody(item)}`).join('\n');
    }
    case 'taskList':
      return (node.content ?? [])
        .map((item) => `- [${item.attrs?.checked === true ? 'x' : ' '}] ${renderListItemBody(item)}`)
        .join('\n');
    case 'listItem':
    case 'taskItem':
      return renderListItemBody(node);
    case 'blockquote':
      return (node.content ?? []).map(renderBlock).join('\n');
    case 'codeBlock':
      return nodeText(node);
    case 'horizontalRule':
      return '---';
    case 'table':
      return (node.content ?? [])
        .map((row) => (row.content ?? []).map((cell) => renderListItemBody(cell).replace(/\n+/g, ' ')).join(' | '))
        .join('\n');
    case 'tableRow':
    case 'tableCell':
    case 'tableHeader':
      return renderListItemBody(node);
    case 'image':
      return typeof node.attrs?.alt === 'string' ? node.attrs.alt : '';
    default:
      return node.content ? node.content.map(renderBlock).join('\n') : node.text ?? '';
  }
}

/** Render the document as plain text. */
export function renderPlain(doc: ProseMirrorNode, _meta?: ExportDocumentMeta): string {
  void _meta;
  const body = (doc.content ?? [])
    .map(renderBlock)
    .filter((block) => block.trim().length > 0)
    .join('\n\n');
  return body ? `${body}\n` : '';
}
