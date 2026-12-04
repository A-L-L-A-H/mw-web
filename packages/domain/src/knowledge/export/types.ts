/**
 * Minimal ProseMirror/TipTap document types for export rendering.
 *
 * The editor stores `editor.getJSON()` in `knowledge_documents.content`, so the
 * export renderer must understand that shape. Only the structural subset used
 * by the editor is modeled here; unknown node types render their children.
 */

export interface ProseMirrorMark {
  readonly type: string;
  readonly attrs?: Readonly<Record<string, unknown>>;
}

export interface ProseMirrorNode {
  readonly type: string;
  readonly attrs?: Readonly<Record<string, unknown>>;
  readonly content?: readonly ProseMirrorNode[];
  readonly text?: string;
  readonly marks?: readonly ProseMirrorMark[];
}

export interface ProseMirrorDoc extends ProseMirrorNode {
  readonly type: 'doc';
}

export interface ExportDocumentMeta {
  readonly title: string;
  readonly locale: string;
  readonly identifier: string;
}

/**
 * Parse stored document content into a ProseMirror document. Stored content is
 * normally `JSON.stringify(editor.getJSON())`; legacy plain-text values are
 * wrapped in a single paragraph, mirroring the web editor's fallback.
 */
export function parseDocumentContent(content: string): ProseMirrorDoc {
  if (content && content.trim()) {
    try {
      const parsed: unknown = JSON.parse(content);
      if (
        parsed &&
        typeof parsed === 'object' &&
        (parsed as { type?: unknown }).type === 'doc'
      ) {
        return parsed as ProseMirrorDoc;
      }
    } catch {
      // Legacy plain-text content is wrapped rather than interpreted as HTML.
    }
    return {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: content }] }],
    };
  }
  return { type: 'doc', content: [] };
}

/** Collect the plain-text content of a node subtree. */
export function nodeText(node: ProseMirrorNode): string {
  if (typeof node.text === 'string') return node.text;
  if (!node.content) return '';
  return node.content.map(nodeText).join('');
}
