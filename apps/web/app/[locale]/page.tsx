import { ConceptList } from '../../src/modules/public/concept-list';
import { EditorialCards } from '../../src/modules/public/editorial-cards';
import { PublicProposals } from '../../src/modules/public/proposals';
import { ResearchIndex } from '../../src/modules/public/research-index';
import { getLocaleFromPath, type SupportedLocale } from '../../src/middleware/i18n';

export default async function PublicHomePage({
  params,
}: {
  readonly params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = (getLocaleFromPath(`/${rawLocale}`) ?? 'id') as SupportedLocale;

  return (
    <div>
      <h1>THE LIVING ATLAS</h1>
      <p>Ontology is the structure. Knowledge is the content.</p>
      <EditorialCards />
      <ConceptList locale={locale} />
      <ResearchIndex />
      <PublicProposals />
    </div>
  );
}
