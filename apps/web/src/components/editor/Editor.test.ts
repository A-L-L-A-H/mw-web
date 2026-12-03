import { describe, expect, test } from 'bun:test';
import { parseEditorContent } from './Editor';
import { MarkdownManager, Markdown } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import { toSafeVideoEmbedUrl } from './VideoEmbed';

describe('editor output formats', () => {
  test('serializes TipTap JSON to Markdown with the official manager', () => {
    const manager = new MarkdownManager({ extensions: [StarterKit, Markdown] });
    const document = {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Hello' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'world' }] },
      ],
    };
    expect(manager.serialize(document)).toBe('# Hello\n\nworld');
  });
});

describe('parseEditorContent', () => {
  test('preserves valid TipTap JSON objects', () => {
    const document = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hello' }] }] };
    expect(parseEditorContent(document)).toEqual(document);
  });

  test('parses JSON strings from document storage', () => {
    const document = { type: 'doc', content: [{ type: 'paragraph' }] };
    expect(parseEditorContent(JSON.stringify(document))).toEqual(document);
  });

  test('renders legacy plain text as text rather than interpreting markup', () => {
    expect(parseEditorContent('<script>alert(1)</script>')).toEqual({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: '<script>alert(1)</script>' }] }],
    });
  });

  test('returns an empty paragraph document for missing or invalid content', () => {
    expect(parseEditorContent(null)).toEqual({ type: 'doc', content: [{ type: 'paragraph' }] });
    expect(parseEditorContent('')).toEqual({ type: 'doc', content: [{ type: 'paragraph' }] });
  });
});

describe('toSafeVideoEmbedUrl', () => {
  test('normalizes YouTube URLs to privacy-enhanced embeds', () => {
    expect(toSafeVideoEmbedUrl('https://youtu.be/dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(toSafeVideoEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  });

  test('normalizes supported Vimeo links', () => {
    expect(toSafeVideoEmbedUrl('https://vimeo.com/123456')).toBe('https://player.vimeo.com/video/123456');
  });

  test('rejects unsupported hosts, protocols and malformed IDs', () => {
    expect(toSafeVideoEmbedUrl('javascript:alert(1)')).toBeNull();
    expect(toSafeVideoEmbedUrl('https://youtube.com.attacker.example/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(toSafeVideoEmbedUrl('https://www.youtube.com/watch?v=short')).toBeNull();
    expect(toSafeVideoEmbedUrl('https://example.com/video')).toBeNull();
  });
});
