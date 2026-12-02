import '../globals.css';
import { getLocaleFromPath, type SupportedLocale } from '../../src/middleware/i18n';
import { enLocale } from '../../src/locales/en';
import { idLocale } from '../../src/locales/id';
import { arLocale } from '../../src/locales/ar';
import { Navigation } from '../../src/modules/public/navigation';

const localeData = { id: idLocale, en: enLocale, ar: arLocale } as const;

export function generateStaticParams() {
  return Object.keys(localeData).map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale: rawLocale } = await params;
  const locale = (getLocaleFromPath(`/${rawLocale}`) ?? 'id') as SupportedLocale;
  const data = localeData[locale];

  return (
    <div lang={locale} dir={data.dir}>
      <Navigation locale={locale} />
      <main>{children}</main>
    </div>
  );
}
