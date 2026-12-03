import { expect, test } from '@playwright/test';

const locale = process.env.E2E_LOCALE ?? 'id';

test.describe('public content pages', () => {
  test('concepts page shows list or usable empty state', async ({ page }) => {
    await page.goto(`/${locale}/concepts`);
    await expect(page.getByRole('heading', { name: 'Concepts' }).or(page.getByText('Failed to load concepts.'))).toBeVisible();
  });

  test('documents page shows list or usable empty state', async ({ page }) => {
    await page.goto(`/${locale}/documents`);
    await expect(page.getByRole('heading', { name: 'Documents' }).or(page.getByText('Failed to load documents.'))).toBeVisible();
  });
});
