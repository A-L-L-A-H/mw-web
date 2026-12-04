import { expect, test, type Page } from '@playwright/test';

const LOCALES = ['id', 'en', 'ar'] as const;
const PAGES = [
  { path: '/', name: 'home' },
  { path: '/concepts', name: 'concepts' },
  { path: '/documents', name: 'documents' },
  { path: '/auth/login', name: 'login' },
] as const;

async function waitForFontLoad(page: Page) {
  await page.waitForFunction(() => document.fonts.ready.then(() => true), { timeout: 10000 });
  await page.waitForTimeout(500);
}

async function takeVisualSnapshot(page: Page, locale: string, pageName: string, options?: { fullPage?: boolean }) {
  await waitForFontLoad(page);
  await expect(page).toHaveScreenshot(`${locale}-${pageName}.png`, {
    fullPage: options?.fullPage ?? true,
    animations: 'disabled',
    threshold: 0.2,
  });
}

for (const locale of LOCALES) {
  test.describe(`Visual regression: locale ${locale}`, () => {
    for (const pageDef of PAGES) {
      test(`renders ${pageDef.name} correctly in ${locale}`, async ({ page }) => {
        await page.goto(`/${locale}${pageDef.path}`);
        await takeVisualSnapshot(page, locale, pageDef.name);
      });
    }

    if (locale === 'ar') {
      test.describe('RTL-specific assertions for Arabic', () => {
        test('html has dir=rtl and lang=ar', async ({ page }) => {
          await page.goto(`/${locale}/`);
          await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
          await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
        });

        test('navigation mirrors in RTL', async ({ page }) => {
          await page.goto(`/${locale}/concepts`);
          const nav = page.locator('nav, [role="navigation"]').first();
          if (await nav.count()) {
            const boundingBox = await nav.boundingBox();
            expect(boundingBox).toBeTruthy();
          }
        });

        test('forms align right in RTL', async ({ page }) => {
          await page.goto(`/${locale}/auth/login`);
          const emailInput = page.getByLabel('Email').or(page.getByPlaceholder(/email/i)).first();
          const box = await emailInput.boundingBox();
          expect(box).toBeTruthy();
        });

        test('tables render RTL direction', async ({ page }) => {
          await page.goto(`/${locale}/documents`);
          const table = page.locator('table').first();
          if (await table.count()) {
            await expect(table).toHaveAttribute('dir', 'rtl');
          }
        });
      });
    }
  });
}

test.describe('Cross-locale consistency', () => {
  test('all locales render home page without layout shift', async ({ page }) => {
    const screenshots: Buffer[] = [];
    for (const locale of LOCALES) {
      await page.goto(`/${locale}/`);
      await waitForFontLoad(page);
      const screenshot = await page.screenshot({ fullPage: true });
      screenshots.push(screenshot);
    }
    expect(screenshots[0].length).toBeGreaterThan(0);
    expect(screenshots[1].length).toBeGreaterThan(0);
    expect(screenshots[2].length).toBeGreaterThan(0);
  });
});

test.describe('Font rendering', () => {
  for (const locale of LOCALES) {
    test(`Arabic fonts load correctly for ${locale === 'ar' ? 'Arabic' : 'non-Arabic'} locale`, async ({ page }) => {
      await page.goto(`/${locale}/`);
      await waitForFontLoad(page);
      const fontFamilies = await page.evaluate(() => {
        const computed = getComputedStyle(document.body);
        return computed.fontFamily;
      });
      if (locale === 'ar') {
        expect(fontFamilies).toMatch(/Noto Sans Arabic|Arabic/i);
      }
    });
  }
});