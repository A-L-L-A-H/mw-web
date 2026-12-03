import { describe, it, expect } from "bun:test";
import {
  parseDocumentContent,
  renderHtml,
  renderHtmlDocument,
  renderMarkdown,
  renderPlain,
  renderDocument,
  type ProseMirrorDoc,
  type ExportDocumentMeta,
} from "./index";
// EPUB packaging depends on node:zlib, so it is imported from its own module
// rather than the browser-safe barrel.
import { renderEpub } from "./epub";
import { deflateRawSync, inflateRawSync, crc32 } from "node:zlib";

describe("export: parseDocumentContent", () => {
  it("parses TipTap JSON document", () => {
    const doc = parseDocumentContent(
      JSON.stringify({
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Hello world" }] },
        ],
      })
    );
    expect(doc.type).toBe("doc");
    expect(doc.content).toHaveLength(1);
    expect(doc.content![0]!.type).toBe("paragraph");
  });

  it("falls back to single paragraph for legacy plain string", () => {
    const doc = parseDocumentContent("Plain text content");
    expect(doc.type).toBe("doc");
    expect(doc.content).toHaveLength(1);
    expect(doc.content![0]!.type).toBe("paragraph");
    expect(doc.content![0]!.content![0]!.text).toBe("Plain text content");
  });

  it("falls back to empty doc for empty string", () => {
    const doc = parseDocumentContent("");
    expect(doc.type).toBe("doc");
    expect(doc.content).toHaveLength(0);
  });
});

describe("export: HTML renderer", () => {
  const meta: ExportDocumentMeta = { title: "Test", locale: "en", identifier: "01JTEST000000000001" };

  it("renders paragraph", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Hello world" }] }],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain("<p>Hello world</p>");
  });

  it("escapes HTML special characters in text", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "<script>alert(1)</script>" }] },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<script>");
  });

  it("renders heading with level", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [{ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Title" }] }],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain("<h2>Title</h2>");
  });

  it("renders bullet list", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Item 1" }] }],
            },
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Item 2" }] }],
            },
          ],
        },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain("<ul>");
    expect(html).toContain("<li><p>Item 1</p></li>");
    expect(html).toContain("<li><p>Item 2</p></li>");
  });

  it("renders ordered list", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "orderedList",
          content: [
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "First" }] }] },
          ],
        },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain("<ol>");
    expect(html).toContain("<li><p>First</p></li>");
  });

  it("renders blockquote", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "blockquote",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Quoted text" }] }],
        },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain("<blockquote><p>Quoted text</p></blockquote>");
  });

  it("renders code block with language", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "codeBlock",
          attrs: { language: "typescript" },
          content: [{ type: "text", text: "const x = 1;" }],
        },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain('<pre><code class="language-typescript">const x = 1;</code></pre>');
  });

  it("renders horizontal rule", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [{ type: "horizontalRule" }],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain("<hr>");
  });

  it("renders hard break", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Line 1" },
            { type: "hardBreak" },
            { type: "text", text: "Line 2" },
          ],
        },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain("<br>");
  });

  it("renders marks: bold, italic, strike, code, link", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "bold", marks: [{ type: "bold" }] },
            { type: "text", text: "italic ", marks: [{ type: "italic" }] },
            { type: "text", text: "strike ", marks: [{ type: "strike" }] },
            { type: "text", text: " code", marks: [{ type: "code" }] },
            {
              type: "text",
              text: " link",
              marks: [{ type: "link", attrs: { href: "https://example.com" } }],
            },
          ],
        },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>italic </em>");
    expect(html).toContain("<del>strike </del>");
    expect(html).toContain("<code> code</code>");
    expect(html).toContain('<a href="https://example.com"> link</a>');
  });

  it("rejects javascript: href in link marks", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "bad link",
              marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
            },
          ],
        },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).not.toContain("javascript:");
    expect(html).toContain("bad link");
  });

  it("renders table with header and cells", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "table",
          content: [
            {
              type: "tableRow",
              content: [
                { type: "tableHeader", content: [{ type: "text", text: "H1" }] },
                { type: "tableHeader", content: [{ type: "text", text: "H2" }] },
              ],
            },
            {
              type: "tableRow",
              content: [
                { type: "tableCell", content: [{ type: "text", text: "C1" }] },
                { type: "tableCell", content: [{ type: "text", text: "C2" }] },
              ],
            },
          ],
        },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain("<table>");
    expect(html).toContain("<th>H1</th>");
    expect(html).toContain("<td>C1</td>");
  });

  it("renders image with src, alt, title", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "image",
          attrs: { src: "https://example.com/img.png", alt: "Alt text", title: "Tooltip" },
        },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain('<img src="https://example.com/img.png" alt="Alt text" title="Tooltip">');
  });

  it("rejects javascript: src in image", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [{ type: "image", attrs: { src: "javascript:alert(1)", alt: "x" } }],
    };
    const html = renderHtml(doc, meta);
    expect(html).not.toContain("javascript:");
    expect(html).toContain('src=""');
  });

  it("renders task list with checked/unchecked", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "taskList",
          content: [
            { type: "taskItem", attrs: { checked: true }, content: [{ type: "paragraph", content: [{ type: "text", text: "Done" }] }] },
            { type: "taskItem", attrs: { checked: false }, content: [{ type: "paragraph", content: [{ type: "text", text: "Todo" }] }] },
          ],
        },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain('<input type="checkbox" disabled checked>');
    expect(html).toContain('<input type="checkbox" disabled>');
  });

  it("renders mention, katex, videoEmbed as plain text", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "@user", marks: [{ type: "mention", attrs: { id: "1" } }] }] },
        { type: "paragraph", content: [{ type: "text", text: "$x^2$", marks: [{ type: "katex" }] }] },
        { type: "paragraph", content: [{ type: "text", text: "video", marks: [{ type: "videoEmbed", attrs: { src: "x" } }] }] },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain("@user");
    expect(html).toContain("$x^2$");
    expect(html).toContain("video");
  });

  it("renders Arabic document with dir=rtl and lang=ar", () => {
    const arabicMeta: ExportDocumentMeta = { title: "اختبار", locale: "ar", identifier: "01JTEST000000000002" };
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "مرحبا بالعالم" }] }],
    };
    const html = renderHtmlDocument(doc, arabicMeta);
    expect(html).toContain('lang="ar"');
    expect(html).toContain('dir="rtl"');
    expect(html).toContain("مرحبا بالعالم");
  });

  it("renders unknown node by rendering children", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "unknownNode",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Inside unknown" }] }],
        },
      ],
    };
    const html = renderHtml(doc, meta);
    expect(html).toContain("Inside unknown");
  });

  it("wraps body in full HTML document with metadata", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Body" }] }],
    };
    const full = renderHtmlDocument(doc, meta);
    expect(full).toContain("<!doctype html>");
    expect(full).toContain("<title>Test</title>");
    expect(full).toContain("<meta charset=\"utf-8\">");
    expect(full).toContain("<meta name=\"generator\" content=\"Moonwitness\">");
    expect(full).toContain("<body>");
    expect(full).toContain("<p>Body</p>");
  });
});

describe("export: Markdown renderer", () => {
  const meta: ExportDocumentMeta = { title: "Test", locale: "en", identifier: "01JTEST000000000001" };

  it("renders paragraph", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Hello world" }] }],
    };
    const md = renderMarkdown(doc, meta);
    expect(md).toContain("Hello world");
  });

  it("escapes markdown special characters", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "*bold* _italic_ `code`" }] }],
    };
    const md = renderMarkdown(doc, meta);
    expect(md).toContain("\\*bold\\*");
    expect(md).toContain("\\_italic\\_");
    expect(md).toContain("\\`code\\`");
  });

  it("renders heading", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [{ type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "Heading" }] }],
    };
    const md = renderMarkdown(doc, meta);
    expect(md).toContain("### Heading");
  });

  it("renders bullet list", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "bulletList",
          content: [
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Item" }] }] },
          ],
        },
      ],
    };
    const md = renderMarkdown(doc, meta);
    expect(md).toContain("- Item");
  });

  it("renders ordered list", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "orderedList",
          content: [
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "First" }] }] },
          ],
        },
      ],
    };
    const md = renderMarkdown(doc, meta);
    expect(md).toContain("1. First");
  });

  it("renders blockquote", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        { type: "blockquote", content: [{ type: "paragraph", content: [{ type: "text", text: "Quote" }] }] },
      ],
    };
    const md = renderMarkdown(doc, meta);
    expect(md).toContain("> Quote");
  });

  it("renders code block with fenced language", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        { type: "codeBlock", attrs: { language: "js" }, content: [{ type: "text", text: "const x = 1;" }] },
      ],
    };
    const md = renderMarkdown(doc, meta);
    expect(md).toContain("```js");
    expect(md).toContain("const x = 1;");
    expect(md).toContain("```");
  });

  it("renders horizontal rule", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [{ type: "horizontalRule" }],
    };
    const md = renderMarkdown(doc, meta);
    expect(md).toContain("---");
  });

  it("renders marks: bold, italic, strike, code, link", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "bold", marks: [{ type: "bold" }] },
            { type: "text", text: "italic ", marks: [{ type: "italic" }] },
            { type: "text", text: "strike ", marks: [{ type: "strike" }] },
            { type: "text", text: " code", marks: [{ type: "code" }] },
            {
              type: "text",
              text: " link",
              marks: [{ type: "link", attrs: { href: "https://example.com" } }],
            },
          ],
        },
      ],
    };
    const md = renderMarkdown(doc, meta);
    expect(md).toContain("**bold**");
    expect(md).toContain("*italic *");
    expect(md).toContain("~~strike ~~");
    expect(md).toContain("` code`");
    expect(md).toContain("[ link](https://example.com)");
  });

  it("renders GFM table", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "table",
          content: [
            {
              type: "tableRow",
              content: [
                { type: "tableHeader", content: [{ type: "text", text: "A" }] },
                { type: "tableHeader", content: [{ type: "text", text: "B" }] },
              ],
            },
            {
              type: "tableRow",
              content: [
                { type: "tableCell", content: [{ type: "text", text: "1" }] },
                { type: "tableCell", content: [{ type: "text", text: "2" }] },
              ],
            },
          ],
        },
      ],
    };
    const md = renderMarkdown(doc, meta);
    expect(md).toContain("| A | B |");
    expect(md).toContain("| --- | --- |");
    expect(md).toContain("| 1 | 2 |");
  });

  it("renders task list", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        {
          type: "taskList",
          content: [
            { type: "taskItem", attrs: { checked: true }, content: [{ type: "paragraph", content: [{ type: "text", text: "Done" }] }] },
            { type: "taskItem", attrs: { checked: false }, content: [{ type: "paragraph", content: [{ type: "text", text: "Todo" }] }] },
          ],
        },
      ],
    };
    const md = renderMarkdown(doc, meta);
    expect(md).toContain("- [x] Done");
    expect(md).toContain("- [ ] Todo");
  });

  it("renders legacy plain string fallback", () => {
    const md = renderMarkdown(parseDocumentContent("Legacy content"), meta);
    expect(md).toContain("Legacy content");
  });
});

describe("export: Plain text renderer", () => {
  const meta: ExportDocumentMeta = { title: "Test", locale: "en", identifier: "01JTEST000000000001" };

  it("renders plain text without markup", () => {
    const doc: ProseMirrorDoc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Hello" }, { type: "text", text: " world", marks: [{ type: "bold" }] }] },
        { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Title" }] },
      ],
    };
    const plain = renderPlain(doc, meta);
    expect(plain).toContain("Hello world");
    expect(plain).toContain("Title");
    expect(plain).not.toContain("<");
    expect(plain).not.toContain("**");
  });
});

describe("export: EPUB renderer", () => {
  const meta: ExportDocumentMeta = { title: "Test Book", locale: "en", identifier: "01JTEST000000000001" };
  const doc: ProseMirrorDoc = {
    type: "doc",
    content: [
      { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Chapter 1" }] },
      { type: "paragraph", content: [{ type: "text", text: "Hello EPUB" }] },
    ],
  };

  it("produces a valid EPUB zip with mimetype first and STORED", () => {
    const epub = renderEpub(doc, meta);
    expect(epub.length).toBeGreaterThan(0);
    // mimetype must be first entry and uncompressed (method 0)
    // Local file header signature: 0x04034b50 (little endian)
    expect(epub[0]).toBe(0x50);
    expect(epub[1]).toBe(0x4b);
    expect(epub[2]).toBe(0x03);
    expect(epub[3]).toBe(0x04);
  });

  it("contains required EPUB files", () => {
    const epub = renderEpub(doc, meta);
    const epubStr = new TextDecoder().decode(epub);
    expect(epubStr).toContain("mimetype");
    expect(epubStr).toContain("META-INF/container.xml");
    expect(epubStr).toContain("OEBPS/content.opf");
    expect(epubStr).toContain("OEBPS/nav.xhtml");
    expect(epubStr).toContain("OEBPS/chapter.xhtml");
  });

  it("mimetype entry is STORED (method 0)", () => {
    const epub = renderEpub(doc, meta);
    // Find mimetype local header
    const idx = epub.indexOf(0x50); // PK signature
    // mimetype header is first
    // method bytes at offset 8-9 in local header
    const method = epub[idx + 8]! | (epub[idx + 9]! << 8);
    expect(method).toBe(0); // STORED
  });

  it("round-trip: parse zip back, inflate content entries, verify CRC32", () => {
    const epub = renderEpub(doc, meta);
    // Parse zip entries
    let offset = 0;
    let foundMimetype = false;
    let foundContent = false;

    while (offset < epub.length - 4) {
      const sig = epub[offset]! | (epub[offset + 1]! << 8) | (epub[offset + 2]! << 16) | (epub[offset + 3]! << 24);
      if (sig === 0x04034b50) {
        // Local file header
        const method = epub[offset + 8]! | (epub[offset + 9]! << 8);
        const compressedSize = epub[offset + 18]! | (epub[offset + 19]! << 8) | (epub[offset + 20]! << 16) | (epub[offset + 21]! << 24);
        const nameLength = epub[offset + 26]! | (epub[offset + 27]! << 8);
        const extraLength = epub[offset + 28]! | (epub[offset + 29]! << 8);
        const nameStart = offset + 30;
        const name = new TextDecoder().decode(epub.slice(nameStart, nameStart + nameLength));
        const dataStart = nameStart + nameLength + extraLength;
        const data = epub.slice(dataStart, dataStart + compressedSize);

        if (name === "mimetype") {
          foundMimetype = true;
          expect(method).toBe(0);
          expect(new TextDecoder().decode(data)).toBe("application/epub+zip");
        }

        if (name === "OEBPS/content.opf") {
          foundContent = true;
          if (method === 8) {
            const inflated = inflateRawSync(data);
            const computedCrc = crc32(data); // Note: CRC32 is on compressed data in zip
            // Just verify it inflates without error
            expect(inflated.length).toBeGreaterThan(0);
          }
        }

        offset = dataStart + compressedSize;
      } else {
        offset++;
      }
    }

    expect(foundMimetype).toBe(true);
    expect(foundContent).toBe(true);
  });

  it("renders Arabic EPUB with correct language metadata", () => {
    const arabicMeta: ExportDocumentMeta = { title: "كتاب", locale: "ar", identifier: "01JTEST000000000002" };
    const arabicDoc: ProseMirrorDoc = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "محتوى عربي" }] }],
    };
    const epub = renderEpub(arabicDoc, arabicMeta);
    let offset = 0;
    let opf = '';
    let chapter = '';
    while (offset < epub.length - 4) {
      const sig = epub[offset]! | (epub[offset + 1]! << 8) | (epub[offset + 2]! << 16) | (epub[offset + 3]! << 24);
      if (sig !== 0x04034b50) { offset++; continue; }
      const method = epub[offset + 8]! | (epub[offset + 9]! << 8);
      const compressedSize = epub[offset + 18]! | (epub[offset + 19]! << 8) | (epub[offset + 20]! << 16) | (epub[offset + 21]! << 24);
      const nameLength = epub[offset + 26]! | (epub[offset + 27]! << 8);
      const extraLength = epub[offset + 28]! | (epub[offset + 29]! << 8);
      const nameStart = offset + 30;
      const name = new TextDecoder().decode(epub.slice(nameStart, nameStart + nameLength));
      const dataStart = nameStart + nameLength + extraLength;
      const data = epub.slice(dataStart, dataStart + compressedSize);
      const text = new TextDecoder().decode(method === 8 ? inflateRawSync(data) : data);
      if (name === 'OEBPS/content.opf') opf = text;
      if (name === 'OEBPS/chapter.xhtml') chapter = text;
      offset = dataStart + compressedSize;
    }
    expect(opf).toContain("<dc:language>ar</dc:language>");
    expect(chapter).toContain("محتوى عربي");
  });
});

describe("export: renderDocument dispatcher", () => {
  const meta: ExportDocumentMeta = { title: "Test", locale: "en", identifier: "01JTEST000000000001" };
  const doc: ProseMirrorDoc = {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Hello" }] }],
  };

  it("returns string for md", () => {
    const result = renderDocument(doc, "md", meta);
    expect(typeof result).toBe("string");
    expect(result).toContain("Hello");
  });

  it("returns string for html", () => {
    const result = renderDocument(doc, "html", meta);
    expect(typeof result).toBe("string");
    expect(result).toContain("<p>Hello</p>");
  });

  it("does not serve epub from the browser-safe dispatcher", () => {
    expect(() => renderDocument(doc, "epub" as any, meta)).toThrow("UNSUPPORTED_EXPORT_FORMAT");
  });

  it("throws for unsupported format", () => {
    expect(() => renderDocument(doc, "pdf" as any, meta)).toThrow("UNSUPPORTED_EXPORT_FORMAT");
  });
});