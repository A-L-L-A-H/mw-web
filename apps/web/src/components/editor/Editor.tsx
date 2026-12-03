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

export type EditorDocument = JSONContent;
export type EditorContentValue = EditorDocument | string | null | undefined;
export type EditorSaveStatus = 'saved' | 'unsaved' | 'saving' | 'error';

export interface EditorOutputFormats {
  json: EditorDocument;
  html: string;
  markdown: string;
}

export interface EditorProps {
  content: EditorContentValue;
  onChange: (content: EditorDocument) => void;
  onOutputChange?: (output: EditorOutputFormats) => void;
  locale?: 'id' | 'en' | 'ar';
  readonly?: boolean;
  placeholder?: string;
  onSave?: (content: EditorDocument) => void | Promise<void>;
  autoSaveDelay?: number;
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
  autoSaveDelay = 2000,
}: EditorProps) {
  const extensions = useMemo(() => createExtensions(locale, placeholder), [locale, placeholder]);
  const onChangeRef = useRef(onChange);
  const onOutputRef = useRef(onOutputChange);
  const onSaveRef = useRef(onSave);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedContentRef = useRef(JSON.stringify(parseEditorContent(content)));
  const editorRef = useRef<ReturnType<typeof useEditor>>(null);
  const [saveStatus, setSaveStatus] = useState<EditorSaveStatus>('saved');
  const [stats, setStats] = useState(() => textStats(''));
  const isSavingRef = useRef(false);

  onChangeRef.current = onChange;
  onOutputRef.current = onOutputChange;
  onSaveRef.current = onSave;

  // Sync content prop changes to editor
  const contentRef = useRef(content);
  contentRef.current = content;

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

  const flushAutosave = useCallback(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (isSavingRef.current) return;
    const editor = editorRef.current;
    const save = onSaveRef.current;
    if (editor && save) {
      void saveNow(true);
    }
  }, []);

  const saveNow = useCallback(async (force = false) => {
    const editor = editorRef.current;
    const save = onSaveRef.current;
    if (!editor || !save) return;
    if (isSavingRef.current) return;

    const document = editor.getJSON();
    const serialized = JSON.stringify(document);
    if (!force && serialized === savedContentRef.current) {
      setSaveStatus('saved');
      return;
    }

    isSavingRef.current = true;
    setSaveStatus('saving');
    try {
      await save(document);
      savedContentRef.current = serialized;
      setSaveStatus('saved');
      // Reschedule autosave after successful save
      if (onSaveRef.current) {
        saveTimerRef.current = setTimeout(() => void saveNow(), autoSaveDelay);
      }
    } catch {
      setSaveStatus('error');
      // Reschedule autosave after error so retries continue
      if (onSaveRef.current) {
        saveTimerRef.current = setTimeout(() => void saveNow(), autoSaveDelay);
      }
    } finally {
      isSavingRef.current = false;
    }
  }, [autoSaveDelay]);

  const editor = useEditor({
    extensions,
    content: parseEditorContent(content),
    editable: !readonly,
    immediatelyRender: false,
    onCreate: ({ editor: createdEditor }) => {
      setStats(textStats(createdEditor.getText()));
    },
    onUpdate: ({ editor: changedEditor }) => {
      const document = changedEditor.getJSON();
      onChangeRef.current(document);
      onOutputRef.current?.({ json: document, html: changedEditor.getHTML(), markdown: changedEditor.getMarkdown() });
      setStats(textStats(changedEditor.getText()));
      setSaveStatus('unsaved');

      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (onSaveRef.current) {
        saveTimerRef.current = setTimeout(() => void saveNow(), autoSaveDelay);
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
          <span data-status={saveStatus}>
            {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? 'Saved' : saveStatus === 'error' ? 'Save failed' : 'Unsaved changes'}
          </span>
          <button type="button" onClick={() => void saveNow(true)} disabled={!onSave || saveStatus === 'saving'}>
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
