import { test, expect, type Page } from '@playwright/test';
import {
  adminApiContext,
  createUserViaApi,
  newApiContext,
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
} from './helpers';

async function uiSignIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
}

test.describe('Admin Create-User page', () => {
  test('admin reaches the page from the dashboard and creates a user', async ({
    page,
  }) => {
    await uiSignIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await expect(page).toHaveURL(/\/$/);

    // The admin-only entry point on the dashboard navigates to the form.
    await page.getByRole('link', { name: /create user/i }).click();
    await expect(page).toHaveURL(/\/admin\/create-user$/);

    const email = `e2e.ui.${Date.now()}@example.com`;
    await page.getByLabel('Full name').fill('UI Created Employee');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Role').selectOption('employee');
    await page.getByRole('button', { name: /create user/i }).click();

    // Success panel shows the new account + its temporary password.
    await expect(page.getByText(`Account created for ${email}`)).toBeVisible();
    await expect(page.getByText(/share it with the new hire/i)).toBeVisible();
  });

  test('a non-admin cannot reach the create-user page', async ({ page }) => {
    // Provision an employee and clear their force-change flag (via the API) so
    // the test exercises the role guard, not the change-password redirect.
    const admin = await adminApiContext();
    const employee = await createUserViaApi(admin, 'employee');
    await admin.dispose();

    const emp = await newApiContext();
    await emp.post('/api/auth/sign-in/email', {
      data: { email: employee.email, password: employee.tempPassword },
    });
    await emp.post('/api/account/change-password', {
      data: {
        currentPassword: employee.tempPassword,
        newPassword: 'EmpUiPass0!1',
      },
    });
    await emp.dispose();

    await uiSignIn(page, employee.email, 'EmpUiPass0!1');
    await expect(page).toHaveURL(/\/$/);

    // RequireRole sends non-admins back to the dashboard.
    await page.goto('/admin/create-user');
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole('heading', { name: 'Dashboard' }),
    ).toBeVisible();
  });
});
