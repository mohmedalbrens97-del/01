import { test, expect, type Page } from '@playwright/test';

// Force-change fixture — provisioned by the seed script (SEED_FIXTURES=true) via
// the Playwright global setup. Values match the defaults in
// server/scripts/seed-admin.ts (seedForceChangeFixture).
const NEWHIRE_EMAIL = 'newhire@example.com';
const NEWHIRE_TEMP_PASSWORD = 'Temp0rary!23';
const NEWHIRE_NEW_PASSWORD = 'NewPassw0rd!99';

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
}

// Serial: these tests share one mutable DB fixture, and the last one changes its
// password. The global setup re-seeds the fixture once per run.
test.describe.serial('Force change password', () => {
  test('a temp-password account is forced to the change-password page', async ({
    page,
  }) => {
    await signIn(page, NEWHIRE_EMAIL, NEWHIRE_TEMP_PASSWORD);

    await expect(page).toHaveURL(/\/change-password$/);
    await expect(page.getByText('Change your password')).toBeVisible();
    // The protected dashboard must not be reachable while the flag is set.
    await page.goto('/');
    await expect(page).toHaveURL(/\/change-password$/);
  });

  test('a wrong current password is rejected and stays on the page', async ({
    page,
  }) => {
    await signIn(page, NEWHIRE_EMAIL, NEWHIRE_TEMP_PASSWORD);
    await expect(page).toHaveURL(/\/change-password$/);

    await page.getByLabel('Current password').fill('WrongTemp!1');
    await page
      .getByLabel('New password', { exact: true })
      .fill(NEWHIRE_NEW_PASSWORD);
    await page.getByLabel('Confirm new password').fill(NEWHIRE_NEW_PASSWORD);
    await page.getByRole('button', { name: /change password/i }).click();

    await expect(
      page.getByText(/current password is incorrect/i),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/change-password$/);
  });

  test('changing the password unblocks the dashboard and persists', async ({
    page,
  }) => {
    await signIn(page, NEWHIRE_EMAIL, NEWHIRE_TEMP_PASSWORD);
    await expect(page).toHaveURL(/\/change-password$/);

    await page.getByLabel('Current password').fill(NEWHIRE_TEMP_PASSWORD);
    await page
      .getByLabel('New password', { exact: true })
      .fill(NEWHIRE_NEW_PASSWORD);
    await page.getByLabel('Confirm new password').fill(NEWHIRE_NEW_PASSWORD);
    await page.getByRole('button', { name: /change password/i }).click();

    // Flag cleared → lands on the dashboard.
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole('heading', { name: 'HR Portal' }),
    ).toBeVisible();

    // New password persists and the force-change flag stays off: sign out, then
    // sign in with the new password and reach the dashboard directly.
    await page.getByRole('button', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await signIn(page, NEWHIRE_EMAIL, NEWHIRE_NEW_PASSWORD);
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole('heading', { name: 'HR Portal' }),
    ).toBeVisible();
  });
});
