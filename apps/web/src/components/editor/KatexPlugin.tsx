import { InputRule, Node, mergeAttributes } from '@tiptap/core';
import type { JSONContent } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import katex from 'katex';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    math: {
      setMath: (formula: string) => ReturnType;
      setMathBlock: (formula: string, display?: boolean) => ReturnType;
    };
  }
}

function renderMathDecorations(doc: ProseMirrorNode, nodeName: string, displayMode: boolean): DecorationSet {
  const decorations: Decoration[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name !== nodeName || typeof node.attrs.formula !== 'string' || !node.attrs.formula) return;

    const rendered = document.createElement(displayMode ? 'div' : 'span');
    rendered.className = displayMode ? 'tiptap-math-block-rendered' : 'tiptap-math-rendered';
    katex.render(node.attrs.formula, rendered, {
      throwOnError: false,
      displayMode: displayMode && node.attrs.display !== false,
      output: 'htmlAndMathml',
    });
    decorations.push(Decoration.widget(pos + 1, rendered, { side: 1 }));
  });
  return DecorationSet.create(doc, decorations);
}

export const KatexPlugin = Node.create({
  name: 'math',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return {
      formula: {
        default: '',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-formula') ?? '',
        renderHTML: (attributes: Record<string, unknown>) => ({ 'data-formula': String(attributes.formula ?? '') }),
      },
    };
  },

  renderText({ node }) {
    return `$${node.attrs.formula ?? ''}$`;
  },

  renderMarkdown: ({ node }) => `$${String(node.attrs?.formula ?? '')}$`,

  parseHTML() {
    return [{ tag: 'span[data-math]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-math': '', class: 'tiptap-math' })];
  },

  addCommands() {
    return {
      setMath: (formula: string) => ({ commands }) => commands.insertContent({ type: this.name, attrs: { formula } }),
      setMathBlock: (formula: string, display = true) => ({ commands }) => commands.insertContent({
        type: 'mathBlock',
        attrs: { formula, display },
      }),
    };
  },

  addInputRules() {
    return [new InputRule({
      find: /\$(?!\$)([^$\n]+)\$$/,
      handler: ({ state, range, match }) => {
        const formula = match[1];
        if (!formula) return;
        state.tr.replaceWith(range.from, range.to, this.type.create({ formula }));
      },
      undoable: true,
    })];
  },

  addProseMirrorPlugins() {
    const key = new PluginKey<DecorationSet>('katex-render');
    const nodeName = this.name;
    return [new Plugin<DecorationSet>({
      key,
      state: {
        init: (_config, state) => renderMathDecorations(state.doc, nodeName, false),
        apply: (transaction, value) => transaction.docChanged
          ? renderMathDecorations(transaction.doc, nodeName, false)
          : value,
      },
      props: { decorations: (state) => key.getState(state) ?? DecorationSet.empty },
    })];
  },
});

export const MathBlock = Node.create({
  name: 'mathBlock',
  group: 'block',
  atom: true,
  isolating: true,

  addAttributes() {
    return {
      formula: { default: '' },
      display: { default: true },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-math-block]' }];
  },

  renderText({ node }) {
    return `$$\n${String(node.attrs?.formula ?? '')}\n$$`;
  },

  renderMarkdown: ({ node }) => `$$\n${String(node.attrs?.formula ?? '')}\n$$`,

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-math-block': '', class: 'tiptap-math-block' })];
  },

  addProseMirrorPlugins() {
    const key = new PluginKey<DecorationSet>('katex-block-render');
    const nodeName = this.name;
    return [new Plugin<DecorationSet>({
      key,
      state: {
        init: (_config, state) => renderMathDecorations(state.doc, nodeName, true),
        apply: (transaction, value) => transaction.docChanged
          ? renderMathDecorations(transaction.doc, nodeName, true)
          : value,
      },
      props: { decorations: (state) => key.getState(state) ?? DecorationSet.empty },
    })];
  },
});

export interface MathBlockAttributes {
  formula: string;
  display?: boolean;
}

export function mathDocument(formula: string): JSONContent {
  return { type: 'mathBlock', attrs: { formula, display: true } };
}
