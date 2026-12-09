import { Link } from '@moonwitness/ui';
import { buildLocalizedPath, translate } from '@allah-com/i18n';
import type { SupportedLocale, TranslationKey } from '@allah-com/i18n';

export const publicNavigation = [
  { key: 'nav.home', path: '/' },
  { key: 'nav.ontology', path: '/concepts' },
  { key: 'nav.research', path: '/research' },
  { key: 'nav.community', path: '/proposals' },
] as const;

export function Navigation({ locale }: { readonly locale: SupportedLocale }) {
  return (
    <nav aria-label={translate(locale, 'nav.knowledge')}>
      <ol>
        {publicNavigation.map((item) => (
          <li key={item.key}>
            <Link href={buildLocalizedPath(locale, item.path)}>
              {translate(locale, item.key as TranslationKey)}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
