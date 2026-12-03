import { NextResponse, type NextRequest } from 'next/server';
import { getLocaleFromAcceptLanguage, getLocaleFromPath, locales } from '@allah-com/i18n';

export const LOCALE_COOKIE = 'NEXT_LOCALE';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const pathLocale = getLocaleFromPath(pathname);
  const cookieLocale = locales.find((locale) => locale === request.cookies.get(LOCALE_COOKIE)?.value);
  const locale = pathLocale ?? cookieLocale ?? getLocaleFromAcceptLanguage(request.headers.get('accept-language'));

  const response = pathLocale
    ? NextResponse.next()
    : NextResponse.redirect(new URL(`/${locale}${pathname === '/' ? '/' : pathname}`, request.url));

  response.cookies.set(LOCALE_COOKIE, locale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
  return response;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|health).*)'],
};
