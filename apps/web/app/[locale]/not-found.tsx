import { defaultLocale, parseLocaleData, translate } from '@allah-com/i18n';

export default async function LocaleNotFound({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale: rawLocale } = await (params ?? Promise.resolve({ locale: '' }));
  const locale = parseLocaleData(rawLocale)?.code ?? defaultLocale;

  return (
    <section aria-label={translate(locale, 'notFound.title')}>
      <h1>{translate(locale, 'notFound.title')}</h1>
      <p>{translate(locale, 'notFound.description')}</p>
      <a href="/id/">{translate(locale, 'notFound.returnHome')}</a>
    </section>
  );
}
