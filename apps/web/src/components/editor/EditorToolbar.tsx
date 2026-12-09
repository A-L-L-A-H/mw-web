'use client';

import type { Editor } from '@tiptap/react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button, SelectField, Input, Label, Field } from '@moonwitness/ui';

interface EditorToolbarProps {
  editor: Editor | null;
}

export function EditorToolbar({ editor }: EditorToolbarProps) {
  const [linkUrl, setLinkUrl] = useState('');
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [promptValue, setPromptValue] = useState<{ kind: 'math' | 'mathBlock' | 'video' | 'image'; value: string } | null>(null);
  const promptInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (promptValue) promptInputRef.current?.focus();
  }, [promptValue]);

  if (!editor) return null;

  const addLink = () => {
    const url = linkUrl.trim();
    if (!/^https?:\/\//i.test(url)) return;
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
    setLinkUrl('');
    setLinkDialogOpen(false);
  };

  const setFontSize = (value: string) => {
    if (value) editor.chain().focus().setFontSize(value).run();
    else editor.chain().focus().unsetFontSize().run();
  };

  const setTextColor = (value: string) => {
    if (value) editor.chain().focus().setColor(value).run();
    else editor.chain().focus().unsetColor().run();
  };

  const setBackgroundColor = (value: string) => {
    if (value) editor.chain().focus().setBackgroundColor(value).run();
    else editor.chain().focus().unsetBackgroundColor().run();
  };

  return (
    <div className="editor-toolbar" role="toolbar" aria-label="Editor formatting tools">
      <div className="toolbar-group">
        <Button type="button" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} aria-label="Undo" title="Undo">↶</Button>
        <Button type="button" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} aria-label="Redo" title="Redo">↷</Button>
      </div>
      <div className="toolbar-divider" />

      <Label className="toolbar-control">
        <span className="sr-only">Block style</span>
        <SelectField
          value={getActiveHeadingLevel(editor)}
          onChange={(event) => {
            const level = Number(event.target.value);
            if (level === 0) editor.chain().focus().setParagraph().run();
            else editor.chain().focus().setHeading({ level: level as 1 | 2 | 3 | 4 | 5 | 6 }).run();
          }}
          aria-label="Block style"
        >
          <option value="0">Paragraph</option>
          {[1, 2, 3, 4, 5, 6].map((level) => <option key={level} value={level}>Heading {level}</option>)}
        </SelectField>
      </Label>
      <div className="toolbar-divider" />

      <div className="toolbar-group">
        <ToolbarButton label="Bold" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><strong>B</strong></ToolbarButton>
        <ToolbarButton label="Italic" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><em>I</em></ToolbarButton>
        <ToolbarButton label="Underline" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}><u>U</u></ToolbarButton>
        <ToolbarButton label="Strikethrough" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>S</ToolbarButton>
        <ToolbarButton label="Highlight" active={editor.isActive('highlight')} onClick={() => editor.chain().focus().toggleHighlight().run()}>Mark</ToolbarButton>
        <ToolbarButton label="Subscript" active={editor.isActive('subscript')} onClick={() => editor.chain().focus().toggleSubscript().run()}>x<sub>2</sub></ToolbarButton>
        <ToolbarButton label="Superscript" active={editor.isActive('superscript')} onClick={() => editor.chain().focus().toggleSuperscript().run()}>x<sup>2</sup></ToolbarButton>
        <ToolbarButton label="Inline code" active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()}><code>&lt;/&gt;</code></ToolbarButton>
      </div>
      <div className="toolbar-divider" />

      <div className="toolbar-group">
        <ToolbarButton label="Bullet list" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>• List</ToolbarButton>
        <ToolbarButton label="Numbered list" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>1. List</ToolbarButton>
        <ToolbarButton label="Task list" active={editor.isActive('taskList')} onClick={() => editor.chain().focus().toggleTaskList().run()}>☐ Task</ToolbarButton>
        <ToolbarButton label="Blockquote" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>❝</ToolbarButton>
        <ToolbarButton label="Code block" active={editor.isActive('codeBlock')} onClick={() => editor.chain().focus().toggleCodeBlock().run()}><code>{'{}'}</code></ToolbarButton>
      </div>
      <div className="toolbar-divider" />

      <div className="toolbar-group">
        <Button type="button" onClick={() => setPromptValue({ kind: 'math', value: '' })} aria-label="Insert inline math" title="Insert inline math">∑x</Button>
        <Button type="button" onClick={() => setPromptValue({ kind: 'mathBlock', value: '' })} aria-label="Insert display math" title="Insert display math">∫f(x)dx</Button>
        <Button type="button" onClick={() => setPromptValue({ kind: 'video', value: '' })} aria-label="Insert video" title="Insert video">Video</Button>
        <Button type="button" onClick={() => setPromptValue({ kind: 'image', value: '' })} aria-label="Insert image" title="Insert image">Image</Button>
        <Button type="button" onClick={() => setLinkDialogOpen(true)} aria-label="Add link" title="Add link" aria-controls="editor-link-url" aria-expanded={linkDialogOpen}>Link</Button>
        <Button type="button" onClick={() => editor.chain().focus().extendMarkRange('link').unsetLink().run()} disabled={!editor.isActive('link')} aria-label="Remove link" title="Remove link">Unlink</Button>
      </div>
      <div className="toolbar-divider" />

      <div className="toolbar-group">
        {(['left', 'center', 'right', 'justify'] as const).map((align) => (
          <ToolbarButton key={align} label={`Align ${align}`} active={editor.isActive({ textAlign: align })} onClick={() => editor.chain().focus().setTextAlign(align).run()}>
            {align === 'left' ? '⇤' : align === 'center' ? '↔' : align === 'right' ? '⇥' : '☷'}
          </ToolbarButton>
        ))}
        <Label className="toolbar-control">
          <span className="sr-only">Font size</span>
          <SelectField value={getActiveFontSize(editor)} onChange={(event) => setFontSize(event.target.value)} aria-label="Font size">
            <option value="">Default size</option>
            <option value="0.875rem">Small</option>
            <option value="1rem">Normal</option>
            <option value="1.25rem">Large</option>
            <option value="1.5rem">Extra large</option>
          </SelectField>
        </Label>
        <Label className="toolbar-control">
          <span className="sr-only">Font family</span>
          <SelectField
            defaultValue=""
            onChange={(event) => event.target.value ? editor.chain().focus().setFontFamily(event.target.value).run() : editor.chain().focus().unsetFontFamily().run()}
            aria-label="Font family"
          >
            <option value="">Default font</option>
            <option value="Georgia, serif">Georgia</option>
            <option value="Arial, sans-serif">Arial</option>
            <option value="monospace">Monospace</option>
          </SelectField>
        </Label>
        <Label className="toolbar-color">
          <span className="sr-only">Text color</span>
          <Input type="color" defaultValue="#1a1a1a" onChange={(event) => setTextColor(event.target.value)} aria-label="Text color" />
        </Label>
        <Label className="toolbar-color">
          <span className="sr-only">Text highlight color</span>
          <Input type="color" defaultValue="#fff3a3" onChange={(event) => setBackgroundColor(event.target.value)} aria-label="Text highlight color" />
        </Label>
        <Button type="button" onClick={() => { setTextColor(''); setBackgroundColor(''); }} aria-label="Clear colors" title="Clear colors">Clear color</Button>
      </div>
      <div className="toolbar-divider" />

      <div className="toolbar-group">
        <Button type="button" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} aria-label="Insert table" title="Insert table">Table</Button>
        <Button type="button" onClick={() => editor.chain().focus().addColumnBefore().run()} disabled={!editor.isActive('tableCell') && !editor.isActive('tableHeader')} aria-label="Add column before">← Col</Button>
        <Button type="button" onClick={() => editor.chain().focus().addColumnAfter().run()} disabled={!editor.isActive('tableCell') && !editor.isActive('tableHeader')} aria-label="Add column after">Col →</Button>
        <Button type="button" onClick={() => editor.chain().focus().addRowBefore().run()} disabled={!editor.isActive('tableCell') && !editor.isActive('tableHeader')} aria-label="Add row before">↑ Row</Button>
        <Button type="button" onClick={() => editor.chain().focus().addRowAfter().run()} disabled={!editor.isActive('tableCell') && !editor.isActive('tableHeader')} aria-label="Add row after">Row ↓</Button>
        <Button type="button" onClick={() => editor.chain().focus().deleteTable().run()} disabled={!editor.isActive('table')} aria-label="Delete table">Delete table</Button>
      </div>

      {promptValue && (
        <form
          className="toolbar-link-dialog"
          role="dialog"
          aria-modal="true"
          aria-label={promptValue.kind === 'math' ? 'Inline LaTeX formula' : promptValue.kind === 'mathBlock' ? 'Display LaTeX formula' : promptValue.kind === 'video' ? 'Video URL' : 'Image URL'}
          onSubmit={(event) => {
            event.preventDefault();
            const value = promptValue.value.trim();
            if (promptValue.kind === 'math' && value) editor.commands.setMath(value);
            if (promptValue.kind === 'mathBlock' && value) editor.commands.setMathBlock(value, true);
            if (promptValue.kind === 'video' && value) editor.commands.setVideoEmbed(value);
            if (promptValue.kind === 'image' && /^https?:\/\//i.test(value)) editor.chain().focus().setImage({ src: value }).run();
            setPromptValue(null);
            editor.commands.focus();
          }}
          onKeyDown={(event) => { if (event.key === 'Escape') { setPromptValue(null); editor.commands.focus(); } }}
        >
          <Label htmlFor="editor-toolbar-prompt">{promptValue.kind === 'math' || promptValue.kind === 'mathBlock' ? 'LaTeX formula' : 'URL'}</Label>
          <Input
            id="editor-toolbar-prompt"
            ref={promptInputRef}
            type={promptValue.kind === 'video' || promptValue.kind === 'image' ? 'url' : 'text'}
            required
            value={promptValue.value}
            onChange={(event) => setPromptValue({ ...promptValue, value: event.target.value })}
            placeholder={promptValue.kind === 'video' ? 'https://youtube.com/watch?v=…' : promptValue.kind === 'image' ? 'https://example.com/image.png' : 'Enter value'}
          />
          <div className="link-dialog-actions">
            <Button type="submit">Insert</Button>
            <Button type="button" onClick={() => { setPromptValue(null); editor.commands.focus(); }}>Cancel</Button>
          </div>
        </form>
      )}

      {linkDialogOpen && (
        <form
          className="toolbar-link-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="Add link"
          onSubmit={(event) => { event.preventDefault(); addLink(); }}
          onKeyDown={(event) => { if (event.key === 'Escape') { setLinkDialogOpen(false); setLinkUrl(''); editor.commands.focus(); } }}
        >
          <Label htmlFor="editor-link-url">Link URL</Label>
          <Input id="editor-link-url" type="url" required value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} placeholder="https://example.com" autoFocus />
          <div className="link-dialog-actions">
            <Button type="submit">Add link</Button>
            <Button type="button" onClick={() => { setLinkDialogOpen(false); setLinkUrl(''); editor.commands.focus(); }}>Cancel</Button>
          </div>
        </form>
      )}
    </div>
  );
}

function ToolbarButton({
  label,
  active = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button type="button" onClick={onClick} className={active ? 'active' : ''} aria-label={label} aria-pressed={active} title={label}>
      {children}
    </Button>
  );
}

function getActiveHeadingLevel(editor: Editor): string {
  for (let level = 1; level <= 6; level += 1) {
    if (editor.isActive('heading', { level })) return String(level);
  }
  return '0';
}

function getActiveFontSize(editor: Editor): string {
  const value = editor.getAttributes('textStyle').fontSize;
  return typeof value === 'string' ? value : '';
}