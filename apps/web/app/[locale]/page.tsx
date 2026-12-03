import { ConceptList } from '../../src/modules/public/concept-list';
import { EditorialCards } from '../../src/modules/public/editorial-cards';
import { PublicProposals } from '../../src/modules/public/proposals';
import { ResearchIndex } from '../../src/modules/public/research-index';
import { buildLocalizedPath, parseLocale, translate, locales, type SupportedLocale } from '@allah-com/i18n';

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
      <h1>{translate(locale, 'footer.tagline')}</h1>
      <p>{translate(locale, 'nav.ontology')} · {translate(locale, 'nav.knowledge')}</p>
      <nav aria-label={translate(locale, 'nav.knowledge')}>
        {locales.map((item) => (
          <a key={item} href={buildLocalizedPath(item, '/')}>{item.toUpperCase()}</a>
        ))}
      </nav>
      <EditorialCards />
      <ConceptList locale={locale} />
      <ResearchIndex />
      <PublicProposals />
    </div>
  );
}
