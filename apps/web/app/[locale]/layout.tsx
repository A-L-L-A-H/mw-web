import '../globals.css';
import { getLocaleFromPath, localeData, parseLocale, type SupportedLocale } from '@allah-com/i18n';
import { Navigation } from '../../src/modules/public/navigation';
import { AuthProvider } from '../../src/lib/auth-context';
import { QueryProvider } from '../../src/lib/query-provider';

export function generateStaticParams() {
  return Object.keys(localeData).map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale: rawLocale } = await params;
  const locale = parseLocale(rawLocale) ?? getLocaleFromPath(`/${rawLocale}`) ?? 'id';
  const data = localeData[locale];

  return (
    <div lang={locale} dir={data.dir}>
      <QueryProvider>
        <AuthProvider>
          <Navigation locale={locale} />
          <main>{children}</main>
        </AuthProvider>
      </QueryProvider>
    </div>
  );
}
