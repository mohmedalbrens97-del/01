import { test, expect, type Page } from '@playwright/test';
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
}

test.describe('Leave balance (UI)', () => {
  test('admin edits an employee allocation and it persists', async ({ page }) => {
    // Provision an employee and learn their Employee.id via the API.
    const admin = await adminApiContext();
    const employee = await readyUserContext(admin, 'employee');
    const meRes = await employee.ctx.get('/api/employees/me');
    const empId = (await meRes.json()).id as string;
    await employee.ctx.dispose();
    await admin.dispose();

    await uiSignIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await expect(page).toHaveURL(/\/$/);

    await page.goto(`/leave/balance/${empId}`);
    // Scope to the Annual row — each row has its own allocation input + Save.
    const annualRow = page.getByRole('row', { name: /annual/i });
    const input = annualRow.getByLabel(/allocated days for annual/i);
    await expect(input).toBeVisible();

    await input.fill('27');
    await annualRow.getByRole('button', { name: /^save$/i }).click();

    // Reload and confirm the new allocation persisted.
    await page.reload();
    await expect(page.getByLabel(/allocated days for annual/i)).toHaveValue('27');
  });

  test('an employee sees their own balance read-only', async ({ page }) => {
    const admin = await adminApiContext();
    const employee = await readyUserContext(admin, 'employee');
    await admin.dispose();
    await employee.ctx.dispose();

    await uiSignIn(page, employee.user.email, employee.password);
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole('link', { name: /my balance/i }).click();
    await expect(page).toHaveURL(/\/leave\/balance$/);

    const table = page.getByRole('table');
    await expect(table.getByText('Annual')).toBeVisible();
    // No editable allocation input for a non-admin.
    await expect(
      page.getByLabel(/allocated days for annual/i),
    ).toHaveCount(0);
  });
});
