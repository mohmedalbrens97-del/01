import { test, expect, type Page } from '@playwright/test';
import { adminApiContext, createUserViaApi, type CreatedUser } from './helpers';

const NEW_PASSWORD = 'NewPassw0rd!99';

// The force-change user is minted through the real admin create-user endpoint
// (as admin) before the suite — the same flow HR uses in production. Unique per
// run, so the destructive change below never needs a fixture reset.
let user: CreatedUser;

test.beforeAll(async () => {
  const admin = await adminApiContext();
  user = await createUserViaApi(admin, 'employee');
  await admin.dispose();
});

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
}

// Serial: tests run in order against the one user, and the last one changes its
// password.
test.describe.serial('Force change password', () => {
  test('a freshly created account is forced to the change-password page', async ({
    page,
  }) => {
    await signIn(page, user.email, user.tempPassword);

    await expect(page).toHaveURL(/\/change-password$/);
    await expect(page.getByText('Change your password')).toBeVisible();
    // The protected dashboard must not be reachable while the flag is set.
    await page.goto('/');
    await expect(page).toHaveURL(/\/change-password$/);
  });

  test('a wrong current password is rejected and stays on the page', async ({
    page,
  }) => {
    await signIn(page, user.email, user.tempPassword);
    await expect(page).toHaveURL(/\/change-password$/);

    await page.getByLabel('Current password').fill('WrongTemp!1');
    await page.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD);
    await page.getByLabel('Confirm new password').fill(NEW_PASSWORD);
    await page.getByRole('button', { name: /change password/i }).click();

    await expect(
      page.getByText(/current password is incorrect/i),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/change-password$/);
  });

  test('changing the password unblocks the dashboard and persists', async ({
    page,
  }) => {
    await signIn(page, user.email, user.tempPassword);
    await expect(page).toHaveURL(/\/change-password$/);

    await page.getByLabel('Current password').fill(user.tempPassword);
    await page.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD);
    await page.getByLabel('Confirm new password').fill(NEW_PASSWORD);
    await page.getByRole('button', { name: /change password/i }).click();

    // Flag cleared → lands on the dashboard.
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole('heading', { name: 'Dashboard' }),
    ).toBeVisible();

    // New password persists and the force-change flag stays off: sign out, then
    // sign in with the new password and reach the dashboard directly.
    await page.getByRole('button', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await signIn(page, user.email, NEW_PASSWORD);
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole('heading', { name: 'Dashboard' }),
    ).toBeVisible();
  });
});
