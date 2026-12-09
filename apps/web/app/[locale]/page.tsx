import { Link } from '@moonwitness/ui';
import { artAssets } from '../../src/design-system/art';
import { ConceptList } from '../../src/modules/public/concept-list';
import { EditorialCards } from '../../src/modules/public/editorial-cards';
import { PublicProposals } from '../../src/modules/public/proposals';
import { ResearchIndex } from '../../src/modules/public/research-index';
import { buildLocalizedPath, parseLocale, translate, locales } from '@allah-com/i18n';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function PublicHomePage({
  params,
}: {
  readonly params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = parseLocale(rawLocale) ?? 'id';

  return (
    <div>
      <header style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <img
          src={artAssets.emblemPath}
          alt="Living Atlas emblem of the A-L-L-A-H.COM knowledge atlas"
          width={96}
          height={96}
        />
        <div>
          <h1>{translate(locale, 'footer.tagline')}</h1>
          <p>{translate(locale, 'nav.ontology')} · {translate(locale, 'nav.knowledge')}</p>
        </div>
      </header>
      <nav aria-label={translate(locale, 'nav.knowledge')}>
        {locales.map((item) => (
          <Link key={item} href={buildLocalizedPath(item, '/')}>
            {item.toUpperCase()}
          </Link>
        ))}
      </nav>
      <EditorialCards />
      <ConceptList locale={locale} />
      <ResearchIndex />
      <PublicProposals />
    </div>
  );
}
