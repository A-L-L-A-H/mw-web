'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PluginKey } from '@tiptap/pm/state';
import { EditorContent, useEditor } from '@tiptap/react';
import { TextStyle, BackgroundColor, FontSize } from '@tiptap/extension-text-style';
import type { JSONContent } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Heading from '@tiptap/extension-heading';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Image from '@tiptap/extension-image';
import Mention from '@tiptap/extension-mention';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Link from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
import Strike from '@tiptap/extension-strike';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Color from '@tiptap/extension-color';
import FontFamily from '@tiptap/extension-font-family';
import Typography from '@tiptap/extension-typography';
import { Markdown } from '@tiptap/markdown';
import { common, createLowlight } from 'lowlight';
import { EditorToolbar } from './EditorToolbar';
import { fetchMentionSuggestions, createMentionRenderer } from './MentionSuggestions';
import { KatexPlugin, MathBlock } from './KatexPlugin';
import { VideoEmbed } from './VideoEmbed';
import { createAutosave, type AutosaveController, type AutosaveState } from '../../lib/autosave';

export type EditorDocument = JSONContent;
export type EditorContentValue = EditorDocument | string | null | undefined;
export type EditorSaveStatus = 'saved' | 'unsaved' | 'saving' | 'error';

export interface EditorOutputFormats {
  json: EditorDocument;
  html: string;
  markdown: string;
}

import type { KnowledgeDocumentRevision } from '@allah-com/domain';

export interface EditorProps {
  content: EditorContentValue;
  onChange: (content: EditorDocument) => void;
  onOutputChange?: (output: EditorOutputFormats) => void;
  locale?: 'id' | 'en' | 'ar';
  readonly?: boolean;
  placeholder?: string;
  onSave?: (content: EditorDocument) => void | Promise<void>;
  autoSaveDelay?: number;
  // G.3 Autosave & Revision History
  document?: { publicId: string; content: string; version: number } | null;
  actorPublicId?: string;
  onRevisionCreate?: (revision: Omit<KnowledgeDocumentRevision, 'publicId' | 'version'>) => Promise<void>;
}

const EMPTY_DOCUMENT: EditorDocument = { type: 'doc', content: [{ type: 'paragraph' }] };
const lowlight = createLowlight(common);

export function parseEditorContent(value: EditorContentValue): EditorDocument {
  if (value && typeof value === 'object' && value.type === 'doc') return value;
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed && typeof parsed === 'object' && 'type' in parsed && parsed.type === 'doc') {
        return parsed as EditorDocument;
      }
    } catch {
      // A legacy plain-text value is shown as text rather than interpreted as HTML.
    }
    return {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: value }] }],
    };
  }
  return EMPTY_DOCUMENT;
}

// Module-level plugin keys to persist across editor recreation
const conceptPluginKey = new PluginKey('concept-mention-suggestion');
const ontologyPluginKey = new PluginKey('ontology-mention-suggestion');

function createExtensions(locale: 'id' | 'en' | 'ar', placeholder: string) {
  const fetchFor = (kind: 'concept' | 'ontology') => ({ query, signal }: { query: string; signal: AbortSignal }) =>
    fetchMentionSuggestions(query, locale, kind, signal);

  return [
    StarterKit.configure({
      codeBlock: false,
      heading: false,
      link: false,
      underline: false,
    }),
    Heading.configure({ levels: [1, 2, 3, 4, 5, 6] }),
    Table.configure({ resizable: true, cellMinWidth: 100, handleWidth: 5 }),
    TableRow,
    TableCell,
    TableHeader,
    CodeBlockLowlight.configure({ lowlight }),
    Image.configure({
      allowBase64: false,
      HTMLAttributes: { class: 'tiptap-image', loading: 'lazy' },
    }),
    Mention.configure({
      HTMLAttributes: { class: 'tiptap-mention' },
      renderText: ({ node }) => `${node.attrs.mentionSuggestionChar ?? '@'}${node.attrs.label ?? node.attrs.id ?? ''}`,
      renderHTML: ({ node }) => [
        'span',
        { 'data-type': 'mention', 'data-id': node.attrs.id, class: 'tiptap-mention' },
        `${node.attrs.mentionSuggestionChar ?? '@'}${node.attrs.label ?? node.attrs.id ?? ''}`,
      ],
      suggestions: [
        {
          char: '@',
          pluginKey: conceptPluginKey,
          minQueryLength: 1,
          debounce: 180,
          items: fetchFor('concept'),
          command: ({ editor, range, props }) => {
            editor.chain().focus().insertContentAt(range, [
              { type: 'mention', attrs: { id: props.id, label: props.label, mentionSuggestionChar: '@' } },
              { type: 'text', text: ' ' },
            ]).run();
          },
          render: createMentionRenderer(conceptPluginKey),
          shouldShow: ({ editor, range }) => {
            // Don't show in code blocks, links, or existing mentions
            const $from = editor.state.doc.resolve(range.from);
            const inCodeBlock = $from.parent.type.name === 'codeBlock';
            const inLink = $from.marks().some(m => m.type.name === 'link');
            const inMention = $from.parent.type.name === 'mention';
            return !inCodeBlock && !inLink && !inMention;
          },
        },
        {
          char: '#',
          pluginKey: ontologyPluginKey,
          minQueryLength: 1,
          debounce: 180,
          items: fetchFor('ontology'),
          command: ({ editor, range, props }) => {
            editor.chain().focus().insertContentAt(range, [
              { type: 'mention', attrs: { id: props.id, label: props.label, mentionSuggestionChar: '#' } },
              { type: 'text', text: ' ' },
            ]).run();
          },
          render: createMentionRenderer(ontologyPluginKey),
          shouldShow: ({ editor, range }) => {
            const $from = editor.state.doc.resolve(range.from);
            const inCodeBlock = $from.parent.type.name === 'codeBlock';
            const inLink = $from.marks().some(m => m.type.name === 'link');
            const inMention = $from.parent.type.name === 'mention';
            return !inCodeBlock && !inLink && !inMention;
          },
        },
      ],
    }),
    Placeholder.configure({ placeholder, emptyNodeClass: 'is-editor-empty' }),
    TaskList,
    TaskItem.configure({ nested: true }),
    Link.configure({
      openOnClick: false,
      HTMLAttributes: { class: 'tiptap-link', rel: 'noopener noreferrer nofollow' },
      protocols: [],
      isAllowedUri: (url: string, ctx: { defaultValidate: (url: string) => boolean }) => /^https?:/i.test(url) && ctx.defaultValidate(url),
    }),
    Underline,
    Strike,
    Subscript,
    Superscript,
    Highlight.configure({ multicolor: true }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    TextStyle,
    Color,
    BackgroundColor,
    FontSize,
    FontFamily,
    Typography,
    Markdown,
    KatexPlugin,
    MathBlock,
    VideoEmbed,
  ];
}

function textStats(text: string) {
  const words = text.trim().split(/\s+/u).filter(Boolean).length;
  return { words, characters: text.length };
}

export function Editor({
  content,
  onChange,
  onOutputChange,
  locale = 'en',
  readonly = false,
  placeholder = 'Start writing…',
  onSave,
  autoSaveDelay = 30000,
  document,
  actorPublicId,
  onRevisionCreate,
}: EditorProps) {
  const extensions = useMemo(() => createExtensions(locale, placeholder), [locale, placeholder]);
  const onChangeRef = useRef(onChange);
  const onOutputRef = useRef(onOutputChange);
  const onSaveRef = useRef(onSave);
  const onRevisionCreateRef = useRef(onRevisionCreate);
  const editorRef = useRef<ReturnType<typeof useEditor>>(null);
  const [saveStatus, setSaveStatus] = useState<EditorSaveStatus>('saved');
  const [stats, setStats] = useState(() => textStats(''));
  const [autosaveState, setAutosaveState] = useState<AutosaveState>({ status: 'idle', lastSavedAt: null, pendingRevision: null });

  onChangeRef.current = onChange;
  onOutputRef.current = onOutputChange;
  onSaveRef.current = onSave;
  onRevisionCreateRef.current = onRevisionCreate;

  // Sync content prop changes to editor
  const contentRef = useRef(content);
  contentRef.current = content;
  const savedContentRef = useRef(JSON.stringify(parseEditorContent(content)));

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const parsed = parseEditorContent(contentRef.current);
    const serialized = JSON.stringify(parsed);
    if (serialized !== savedContentRef.current) {
      editor.commands.setContent(parsed);
      savedContentRef.current = serialized;
      setSaveStatus('saved');
    }
  }, [content]);

  // Autosave controller
  const autosaveRef = useRef<AutosaveController | null>(null);
  const documentRef = useRef(document);
  documentRef.current = document;
  const actorPublicIdRef = useRef(actorPublicId);
  actorPublicIdRef.current = actorPublicId;
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const autoSaveDelayRef = useRef(autoSaveDelay);
  autoSaveDelayRef.current = autoSaveDelay;

  useEffect(() => {
    if (!onSave || !onRevisionCreate) return;

    const controller = createAutosave({
      delayMs: autoSaveDelayRef.current,
      getDocument: () => {
        const current = documentRef.current;
        if (!current || !actorPublicIdRef.current) return null;
        return {
          publicId: current.publicId as any,
          locale: localeRef.current,
          title: '',
          slug: '',
          content: current.content,
          format: 'markdown' as const,
          status: 'draft' as const,
          authorPublicId: actorPublicIdRef.current as any,
          publishedAt: null,
          tags: [] as readonly string[],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      },
      getActorPublicId: () => actorPublicIdRef.current as any,
      onSave: async (editorContent: JSONContent) => {
        await onSaveRef.current?.(editorContent);
      },
      onRevisionCreate: async (revision) => {
        await onRevisionCreateRef.current?.(revision);
      },
    });

    autosaveRef.current = controller;

    const unsubscribe = controller.subscribe((state) => {
      setAutosaveState(state);
    });

    return () => {
      unsubscribe();
      controller.destroy();
      autosaveRef.current = null;
    };
  }, [onSave, onRevisionCreate]);

  const flushAutosave = useCallback(() => {
    if (autosaveRef.current) {
      const editor = editorRef.current;
      if (editor) {
        autosaveRef.current.saveOnBlur(editor.getJSON());
      }
    }
  }, []);

  const saveNow = useCallback(async (force = false) => {
    const editor = editorRef.current;
    const save = onSaveRef.current;
    if (!editor || !save) return;

    const documentContent = editor.getJSON();
    const serialized = JSON.stringify(documentContent);
    if (!force && serialized === savedContentRef.current) {
      setSaveStatus('saved');
      return;
    }

    setSaveStatus('saving');
    try {
      await save(documentContent);
      savedContentRef.current = serialized;
      setSaveStatus('saved');
      // Let autosave controller handle revision creation; don't double-save
    } catch (error) {
      setSaveStatus('error');
      throw error;
    }
  }, []);

  const handleBlurRef = useRef<() => void>(() => {});
  const handleBlur = useCallback(() => {
    if (autosaveRef.current) {
      const editor = editorRef.current;
      if (editor) {
        autosaveRef.current.saveOnBlur(editor.getJSON());
      }
    }
  }, []);
  handleBlurRef.current = handleBlur;

  const editor = useEditor({
    extensions,
    content: parseEditorContent(content),
    editable: !readonly,
    immediatelyRender: false,
    editorProps: {
      handleDOMEvents: {
        blur: () => {
          handleBlurRef.current();
          return false;
        },
      },
    },
    onCreate: ({ editor: createdEditor }) => {
      setStats(textStats(createdEditor.getText()));
    },
    onUpdate: ({ editor: changedEditor }) => {
      const document = changedEditor.getJSON();
      onChangeRef.current(document);
      onOutputRef.current?.({ json: document, html: changedEditor.getHTML(), markdown: changedEditor.getMarkdown() });
      setStats(textStats(changedEditor.getText()));
      setSaveStatus('unsaved');

      if (autosaveRef.current) {
        autosaveRef.current.scheduleSave(document);
      }
    },
  }, [extensions, readonly]);

  editorRef.current = editor;

  useEffect(() => () => {
    flushAutosave();
  }, [flushAutosave]);

  const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      void saveNow(true);
    }
  }, [saveNow]);

  if (!editor) return null;

  // Derive save status from autosave if available
  const effectiveSaveStatus = autosaveState.status === 'saving' ? 'saving' : autosaveState.status === 'error' ? 'error' : saveStatus;

  return (
    <section className="editor-container" aria-label={readonly ? 'Document content' : 'Document editor'} onKeyDown={handleKeyDown}>
      {!readonly && <EditorToolbar editor={editor} />}
      <div className="editor-wrapper">
        <EditorContent editor={editor} />
      </div>
      {!readonly && (
        <footer className="editor-status" aria-live="polite">
          <span>{stats.words} words</span>
          <span>{stats.characters} characters</span>
          <span data-status={effectiveSaveStatus}>
            {effectiveSaveStatus === 'saving' ? 'Saving…' : effectiveSaveStatus === 'saved' ? 'Saved' : effectiveSaveStatus === 'error' ? 'Save failed' : 'Unsaved changes'}
          </span>
          {autosaveState.lastSavedAt && (
            <span className="autosave-last-saved" title={autosaveState.lastSavedAt.toISOString()}>
              Last saved: {autosaveState.lastSavedAt.toLocaleTimeString()}
            </span>
          )}
          <button type="button" onClick={() => void saveNow(true)} disabled={!onSave || effectiveSaveStatus === 'saving'}>
            Save now
          </button>
        </footer>
      )}
    </section>
  );
}

export interface EditorViewProps {
  content: EditorContentValue;
  locale?: 'id' | 'en' | 'ar';
}

export function EditorView({ content, locale = 'en' }: EditorViewProps) {
  const extensions = useMemo(() => createExtensions(locale, ''), [locale]);
  const contentRef = useRef(content);
  contentRef.current = content;

  const editor = useEditor({
    extensions,
    content: parseEditorContent(content),
    editable: false,
    immediatelyRender: false,
  }, [extensions]);

  // Sync content prop changes to editor
  useEffect(() => {
    if (!editor) return;
    const parsed = parseEditorContent(contentRef.current);
    editor.commands.setContent(parsed);
  }, [content, editor]);

  if (!editor) return <div className="tiptap-view-loading" aria-busy="true">Loading…</div>;
  return <div className="editor-view-container"><EditorContent editor={editor} /></div>;
}
