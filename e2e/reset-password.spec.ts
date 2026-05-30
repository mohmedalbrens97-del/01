import { test, expect } from '@playwright/test';
import {
  adminApiContext,
  createUserViaApi,
  getResetTokenViaDb,
} from './helpers';

const NEW_PASSWORD = 'Resetpassw0rd!7';

test.describe('Password reset', () => {
  test('forgot-password shows a neutral confirmation (no account enumeration)', async ({
    page,
  }) => {
    await page.goto('/forgot-password');
    // An address that definitely has no account: the response must look exactly
    // like the success case so the page never reveals who is registered.
    await page.getByLabel('Email').fill('definitely-not-a-user@example.com');
    await page.getByRole('button', { name: /send reset link/i }).click();

    await expect(page.getByText(/if an account exists/i)).toBeVisible();
  });

  test('an invalid or expired link shows the recovery state', async ({
    page,
  }) => {
    await page.goto('/reset-password?error=INVALID_TOKEN');

    await expect(page.getByText(/invalid or has expired/i)).toBeVisible();
    await expect(
      page.getByRole('link', { name: /request a new link/i }),
    ).toBeVisible();
  });

  test('a user resets their password and signs in with the new one', async ({
    page,
  }) => {
    // Fresh account via the real admin create-user flow (unique per run).
    const admin = await adminApiContext();
    const user = await createUserViaApi(admin, 'employee');
    await admin.dispose();

    // Request the reset through the UI...
    await page.goto('/forgot-password');
    await page.getByLabel('Email').fill(user.email);
    await page.getByRole('button', { name: /send reset link/i }).click();
    await expect(page.getByText(/if an account exists/i)).toBeVisible();

    // ...then follow the link the server would have emailed (token from the DB,
    // since it isn't returned over the API).
    const token = getResetTokenViaDb(user.email);
    await page.goto(`/reset-password?token=${token}`);

    await page.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD);
    await page.getByLabel('Confirm new password').fill(NEW_PASSWORD);
    await page.getByRole('button', { name: /reset password/i }).click();

    await expect(page.getByText(/password has been changed/i)).toBeVisible();

    // The new password works at login. The account was created with
    // mustChangePassword=true, but a completed reset clears that flag
    // (auth.ts onPasswordReset), so login lands on the dashboard directly.
    await page.goto('/login');
    await page.getByLabel('Email').fill(user.email);
    await page.getByLabel('Password', { exact: true }).fill(NEW_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole('heading', { name: 'Dashboard' }),
    ).toBeVisible();
  });
});
