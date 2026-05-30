import { test, expect } from '@playwright/test';

// Seeded by `npm run seed` in the server workspace.
const ADMIN_EMAIL = 'admin@example.com';
const ADMIN_PASSWORD = 'Passw0rd!23';

test.describe('Authentication', () => {
  test('redirects unauthenticated visitors to the login page', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('HR Portal — enter your credentials')).toBeVisible();
  });

  test('renders the login form', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });

  // Client-side form validation (invalid email, empty password) is covered by
  // fast Vitest component tests (client/src/pages/*.test.tsx) — no browser or
  // server needed — so it is intentionally not duplicated here. e2e keeps only
  // genuine browser+server flows below.

  test('rejects invalid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(ADMIN_EMAIL);
    await page.getByLabel('Password', { exact: true }).fill('wrong-password');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/invalid|incorrect|credential|unable/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('signs in with valid credentials and signs out', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(ADMIN_EMAIL);
    await page.getByLabel('Password', { exact: true }).fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByText(ADMIN_EMAIL)).toBeVisible();

    await page.getByRole('button', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByLabel('Email')).toBeVisible();
  });
});
