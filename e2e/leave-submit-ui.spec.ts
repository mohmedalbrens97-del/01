import { test, expect, type Page } from '@playwright/test';
import { adminApiContext, readyUserContext } from './helpers';

async function uiSignIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
}

test.describe('Submit & cancel leave (UI)', () => {
  test('employee submits a request, sees it pending, then cancels it', async ({
    page,
  }) => {
    // Provision an employee already past the forced password change (via API),
    // so the UI flow starts on the dashboard, not the change-password screen.
    const admin = await adminApiContext();
    const { user, password } = await readyUserContext(admin, 'employee');
    await admin.dispose();

    await uiSignIn(page, user.email, password);
    await expect(page).toHaveURL(/\/$/);

    // Go to the Submit Leave form via the nav.
    await page.getByRole('link', { name: /submit leave/i }).click();
    await expect(page).toHaveURL(/\/leave\/submit$/);

    // Fill it out — a Mon–Fri range.
    await page.getByLabel('Leave type').selectOption({ index: 1 });
    await page.getByLabel('Start date').fill('2026-06-01');
    await page.getByLabel('End date').fill('2026-06-05');
    await page.getByRole('button', { name: /submit request/i }).click();

    // Lands on My Leave with a pending row.
    await expect(page).toHaveURL(/\/leave\/mine$/);
    const table = page.getByRole('table');
    await expect(table.getByText('Pending')).toBeVisible();
    // Working-days cell (exact, so it doesn't match the "…-06-05" date string).
    await expect(table.getByRole('cell', { name: '5', exact: true })).toBeVisible();

    // Cancel it; the empty state appears.
    await page.getByRole('button', { name: /^cancel$/i }).click();
    await expect(page.getByText(/no leave requests yet/i)).toBeVisible();
  });
});
