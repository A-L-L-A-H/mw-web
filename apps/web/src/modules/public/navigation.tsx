import { buildLocalizedPath } from '../../middleware/i18n';
import type { SupportedLocale } from '../../middleware/i18n';

export const publicNavigation = [
  { key: 'nav_home', path: '/' },
  { key: 'nav_ontology', path: '/concepts' },
  { key: 'nav_research', path: '/research' },
  { key: 'nav_community', path: '/proposals' },
] as const;

export function Navigation({ locale }: { readonly locale: SupportedLocale }) {
  return (
    <nav aria-label="Primary">
      <ol>
        {publicNavigation.map((item) => (
          <li key={item.key}><a href={buildLocalizedPath(locale, item.path)}>{item.key}</a></li>
        ))}
      </ol>
    </nav>
  );
}
