import { PluginKey } from '@tiptap/pm/state';
import type { SuggestionKeyDownProps, SuggestionProps } from '@tiptap/suggestion';
import { exitSuggestion } from '@tiptap/suggestion';
import type { ConceptPage, OntologyPage } from '@allah-com/api-client';
import { apiClient } from '../../lib/api-client';

export interface MentionItem {
  id: string;
  label: string;
  type: 'concept' | 'ontology';
  description: string;
}

export async function fetchMentionSuggestions(
  query: string,
  locale: 'id' | 'en' | 'ar',
  kind: MentionItem['type'],
  signal: AbortSignal,
): Promise<MentionItem[]> {
  const normalizedQuery = query.trim().toLocaleLowerCase(locale);
  if (!normalizedQuery) return [];

  if (kind === 'concept') {
    const page = await apiClient.get<ConceptPage>('/v1/concepts', {
      params: { limit: 100, locale, status: 'published' },
      signal,
    });
    return page.items
      .map((concept) => {
        const label = concept.labels[locale] ?? concept.labels.en ?? concept.publicId;
        const description = concept.summary?.[locale] ?? '';
        return {
          id: concept.publicId,
          label,
          type: 'concept' as const,
          description,
        };
      })
      .filter((item) => `${item.label} ${item.description}`.toLocaleLowerCase(locale).includes(normalizedQuery))
      .slice(0, 10);
  }

  const page = await apiClient.get<OntologyPage>('/v1/ontologies', {
    params: { limit: 100, locale },
    signal,
  });
  return page.items
    .map((ontology) => ({
      id: ontology.publicId,
      label: ontology.title,
      type: 'ontology' as const,
      description: ontology.description ?? '',
    }))
    .filter((item) => `${item.label} ${item.description}`.toLocaleLowerCase(locale).includes(normalizedQuery))
    .slice(0, 10);
}

export function createMentionRenderer(pluginKey: PluginKey) {
  return () => {
    let menu: HTMLDivElement | null = null;
    let unmount: (() => void) | null = null;
    let current: SuggestionProps<MentionItem, MentionItem> | null = null;
    let selectedIndex = 0;

    const renderItems = () => {
      if (!menu || !current) return;
      menu.replaceChildren();
      menu.setAttribute('aria-label', current.query.startsWith('#') ? 'Ontology suggestions' : 'Concept suggestions');

      if (current.items.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'mention-suggestions-empty';
        empty.textContent = current.loading ? 'Searching…' : 'No matches';
        menu.append(empty);
        return;
      }

      current.items.forEach((item, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = index === selectedIndex ? 'mention-suggestion is-selected' : 'mention-suggestion';
        button.setAttribute('role', 'option');
        button.setAttribute('aria-selected', String(index === selectedIndex));
        button.addEventListener('mousedown', (event) => event.preventDefault());
        button.addEventListener('mouseenter', () => {
          selectedIndex = index;
          renderItems();
        });
        button.addEventListener('click', () => {
          const active = current;
          if (active) active.command(item);
        });

        const label = document.createElement('span');
        label.className = 'mention-suggestion-label';
        label.textContent = item.label;
        button.append(label);
        if (item.description) {
          const description = document.createElement('small');
          description.className = 'mention-suggestion-description';
          description.textContent = item.description;
          button.append(description);
        }
        const targetMenu = menu;
        if (targetMenu) targetMenu.append(button);
      });
    };

    const update = (props: SuggestionProps<MentionItem, MentionItem>) => {
      current = props;
      selectedIndex = Math.min(selectedIndex, Math.max(props.items.length - 1, 0));

      if (!menu) {
        menu = document.createElement('div');
        menu.className = 'mention-suggestions';
        menu.setAttribute('role', 'listbox');
        unmount = props.mount(menu);
      }
      renderItems();
    };

    const onKeyDown = ({ event, view }: SuggestionKeyDownProps) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const itemCount = current?.items.length ?? 0;
        if (itemCount === 0) return true;
        selectedIndex = Math.min(selectedIndex + 1, itemCount - 1);
        renderItems();
        return true;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        selectedIndex = Math.max(selectedIndex - 1, 0);
        renderItems();
        return true;
      }
      if (event.key === 'Enter') {
        const active = current;
        const item = active?.items[selectedIndex];
        if (active && item) {
          event.preventDefault();
          active.command(item);
          return true;
        }
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        exitSuggestion(view, pluginKey);
        return true;
      }
      return false;
    };

    return {
      onStart: update,
      onUpdate: update,
      onKeyDown,
      onExit: () => {
        unmount?.();
        menu = null;
        unmount = null;
        current = null;
        selectedIndex = 0;
      },
    };
  };
}
