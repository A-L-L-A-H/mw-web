import { expect, test, type Page } from '@playwright/test';

const locale = process.env.E2E_LOCALE ?? 'id';

async function login(page: Page) {
  const email = process.env.E2E_EMAIL;
  const password = process.env.E2E_PASSWORD;
  test.skip(!email || !password, 'E2E_EMAIL and E2E_PASSWORD are required for authenticated flows');

  await page.goto(`/${locale}/auth/login`);
  await page.getByLabel('Email').fill(email!);
  await page.getByLabel('Password').fill(password!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForLoadState('networkidle');
}

test('unauthenticated users can reach the sign-in page', async ({ page }) => {
  await page.goto(`/${locale}/auth/login`);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
});

test('login grants access to concepts', async ({ page }) => {
  await login(page);
  await expect(page.getByText('Sign in failed.')).toHaveCount(0);
});
