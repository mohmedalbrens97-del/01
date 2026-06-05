import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import {
  adminApiContext,
  readyUserContext,
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
} from './helpers';

async function uiSignIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function myEmployeeId(ctx: APIRequestContext): Promise<string> {
  const res = await ctx.get('/api/employees/me');
  const body = (await res.json()) as { id: string };
  return body.id;
}

test.describe('Offboard / reactivate from the employee profile', () => {
  test('admin offboards an employee, sees the badge, then reactivates', async ({
    page,
  }) => {
    // Provision a target employee and learn their HR record id.
    const admin = await adminApiContext();
    const { ctx: userCtx } = await readyUserContext(admin, 'employee');
    const empId = await myEmployeeId(userCtx);
    await userCtx.dispose();
    await admin.dispose();

    await uiSignIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await page.goto(`/employees/${empId}`);

    // Offboard via the dialog.
    await page.getByRole('button', { name: 'Offboard' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Reason').selectOption('resignation');
    await dialog.getByLabel('Note (optional)').fill('Left for a new role.');
    await dialog.getByRole('button', { name: 'Offboard' }).click();

    // The profile now shows the former-employee badge + the captured reason.
    await expect(page.getByText('Former employee')).toBeVisible();
    await expect(page.getByText('Resignation')).toBeVisible();

    // Reactivate restores the active badge.
    await page.getByRole('button', { name: 'Reactivate' }).click();
    await expect(page.getByText('Active')).toBeVisible();
    await expect(page.getByText('Former employee')).toHaveCount(0);
  });
});
