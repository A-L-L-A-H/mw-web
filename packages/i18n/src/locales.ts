import type { Locale } from './config';

export interface LocaleDefinition {
  readonly code: Locale;
  readonly dir: 'ltr' | 'rtl';
  readonly name: string;
  readonly translations: Readonly<Record<string, string>>;
}

export const idLocale: LocaleDefinition = {
  code: 'id',
  dir: 'ltr',
  name: 'Bahasa Indonesia',
  translations: {
    'common.home': 'Beranda',
    'common.search': 'Cari konsep, dokumen, atau penelitian...',
    'common.login': 'Masuk',
    'common.signup': 'Daftar',
    'nav.home': 'Beranda',
    'nav.ontology': 'Ontologi',
    'nav.knowledge': 'Pengetahuan',
    'nav.research': 'Penelitian',
    'nav.community': 'Komunitas',
    'nav.admin': 'Admin',
    'auth.login': 'Masuk',
    'auth.signup': 'Daftar',
    'concepts.title': 'Konsep',
    'documents.title': 'Dokumen',
    'research.title': 'Penelitian',
    'community.title': 'Komunitas',
    'notFound.title': '404 — Halaman Tidak Ditemukan',
    'notFound.description': 'Halaman yang diminta tidak tersedia dalam bahasa ini.',
    'notFound.returnHome': 'Kembali ke beranda bahasa Indonesia',
    'footer.tagline': 'Atlas Kehidupan dan Pengetahuan Terbuka',
  },
};

export const enLocale: LocaleDefinition = {
  code: 'en',
  dir: 'ltr',
  name: 'English',
  translations: {
    'common.home': 'Home',
    'common.search': 'Search concepts, documents, or research...',
    'common.login': 'Sign In',
    'common.signup': 'Sign Up',
    'nav.home': 'Home',
    'nav.ontology': 'Ontology',
    'nav.knowledge': 'Knowledge',
    'nav.research': 'Research',
    'nav.community': 'Community',
    'nav.admin': 'Admin',
    'auth.login': 'Sign In',
    'auth.signup': 'Sign Up',
    'concepts.title': 'Concepts',
    'documents.title': 'Documents',
    'research.title': 'Research',
    'community.title': 'Community',
    'notFound.title': '404 — Page Not Found',
    'notFound.description': 'The requested page does not exist in this locale.',
    'notFound.returnHome': 'Return to the Indonesian home page',
    'footer.tagline': 'The Living Atlas and Knowledge Platform',
  },
};

export const arLocale: LocaleDefinition = {
  code: 'ar',
  dir: 'rtl',
  name: 'العربية',
  translations: {
    'common.home': 'الرئيسية',
    'common.search': 'ابحث عن المفاهيم أو الوثائق أو الأبحاث...',
    'common.login': 'تسجيل الدخول',
    'common.signup': 'إنشاء حساب',
    'nav.home': 'الرئيسية',
    'nav.ontology': 'أنطولوجيا',
    'nav.knowledge': 'المعرفة',
    'nav.research': 'البحث',
    'nav.community': 'المجتمع',
    'nav.admin': 'الإدارة',
    'auth.login': 'تسجيل الدخول',
    'auth.signup': 'إنشاء حساب',
    'concepts.title': 'المفاهيم',
    'documents.title': 'الوثائق',
    'research.title': 'البحث',
    'community.title': 'المجتمع',
    'notFound.title': '٤٠٤ — الصفحة غير موجودة',
    'notFound.description': 'الصفحة المطلوبة غير موجودة بهذه اللغة.',
    'notFound.returnHome': 'العودة إلى الصفحة الرئيسية باللغة الإندونيسية',
    'footer.tagline': 'الأطلس الحي ومنصة المعرفة',
  },
};

export const localeData = {
  id: idLocale,
  en: enLocale,
  ar: arLocale,
} as const satisfies Record<Locale, LocaleDefinition>;

export type TranslationKey = keyof typeof enLocale.translations;

export interface TranslateOptions {
  readonly params?: Readonly<Record<string, string | number>>;
}

export function translate(locale: Locale, key: TranslationKey, options: TranslateOptions = {}): string {
  const template = localeData[locale].translations[key] ?? localeData.en.translations[key] ?? key;
  if (!options.params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = options.params?.[name];
    return value === undefined ? match : String(value);
  });
}
