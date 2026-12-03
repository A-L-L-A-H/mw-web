import { Node, mergeAttributes } from '@tiptap/core';

export function toSafeVideoEmbedUrl(input: string): string | null {
  try {
    const url = new URL(input.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

    const host = url.hostname.toLowerCase();
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }

    if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') {
      const id = url.searchParams.get('v');
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }

    if (host === 'youtube-nocookie.com' || host === 'www.youtube-nocookie.com') {
      const match = url.pathname.match(/^\/embed\/([A-Za-z0-9_-]{11})$/);
      return match ? `https://www.youtube-nocookie.com/embed/${match[1]}` : null;
    }

    if (host === 'vimeo.com' || host === 'www.vimeo.com') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }

    if (host === 'player.vimeo.com') {
      const match = url.pathname.match(/^\/video\/(\d+)$/);
      return match ? `https://player.vimeo.com/video/${match[1]}` : null;
    }

    return null;
  } catch {
    return null;
  }
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    videoEmbed: {
      setVideoEmbed: (url: string) => ReturnType;
    };
  }
}

export const VideoEmbed = Node.create({
  name: 'videoEmbed',
  group: 'block',
  atom: true,
  isolating: true,

  addAttributes() {
    return {
      src: {
        default: null,
        parseHTML: (element) => toSafeVideoEmbedUrl(element.getAttribute('src') ?? ''),
        renderHTML: (attributes) => ({ src: toSafeVideoEmbedUrl(String(attributes.src ?? '')) ?? '' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'iframe[data-video-embed]' }];
  },

  renderText({ node }) {
    return toSafeVideoEmbedUrl(String(node.attrs?.src ?? '')) ?? '';
  },

  renderMarkdown: ({ node }) => {
    const src = toSafeVideoEmbedUrl(String(node.attrs?.src ?? ''));
    return src ? `[Video](${src})` : '';
  },

  renderHTML({ HTMLAttributes }) {
    const src = toSafeVideoEmbedUrl(String(HTMLAttributes.src ?? ''));
    if (!src) return ['div', { 'data-video-embed-invalid': '' }, 'Unsupported video embed'];

    return [
      'div',
      mergeAttributes({ class: 'tiptap-video-embed' }),
      [
        'iframe',
        {
          'data-video-embed': '',
          src,
          title: 'Embedded video',
          loading: 'lazy',
          referrerpolicy: 'strict-origin-when-cross-origin',
          sandbox: 'allow-scripts allow-same-origin allow-presentation',
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
          allowfullscreen: 'true',
        },
      ],
    ];
  },

  addCommands() {
    return {
      setVideoEmbed:
        (url: string) =>
        ({ commands }) => {
          const src = toSafeVideoEmbedUrl(url);
          if (!src) return false;
          return commands.insertContent({ type: this.name, attrs: { src } });
        },
    };
  },
});