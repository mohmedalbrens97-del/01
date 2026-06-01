import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { adminApiContext, readyUserContext } from './helpers';

// e2e golden path for the team calendar (Phase 3, Step 5): an employee's request
// is submitted and approved (set up via the API, like the other leave UI specs),
// then the employee opens the Team Calendar page and sees the absence rendered
// with their name. The calendar opens on the current month, so the absence is
// placed on clear weekdays within it.

async function uiSignIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
}

async function myEmployeeId(ctx: APIRequestContext): Promise<string> {
  const res = await ctx.get('/api/employees/me');
  expect(res.ok()).toBeTruthy();
  return (await res.json()).id as string;
}

async function firstLeaveTypeId(ctx: APIRequestContext): Promise<string> {
  const res = await ctx.get('/api/leave-types');
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as Array<{ id: string }>)[0].id;
}

// Two days inside the current month (well clear of month boundaries), so the
// browser calendar — which opens on today's month — shows the absence.
function currentMonthRange(): { start: string; end: string } {
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return { start: `${ym}-20`, end: `${ym}-22` };
}

test.describe('Team calendar (UI)', () => {
  test('an approved absence shows on the team calendar', async ({ page }) => {
    const admin = await adminApiContext();

    // Manager + direct report, so the manager can approve the request.
    const mgr = await readyUserContext(admin, 'manager');
    const emp = await readyUserContext(admin, 'employee');
    const empId = await myEmployeeId(emp.ctx);
    const setMgr = await admin.patch(`/api/employees/${empId}`, {
      data: { managerId: await myEmployeeId(mgr.ctx) },
    });
    expect(setMgr.ok(), await setMgr.text()).toBeTruthy();

    const leaveTypeId = await firstLeaveTypeId(emp.ctx);
    const { start, end } = currentMonthRange();
    const create = await emp.ctx.post('/api/leaves', {
      data: { leaveTypeId, startDate: start, endDate: end },
    });
    expect(create.status(), await create.text()).toBe(201);
    const { id } = await create.json();

    const decide = await mgr.ctx.post(`/api/leaves/${id}/decision`, {
      data: { decision: 'approved' },
    });
    expect(decide.status(), await decide.text()).toBe(200);

    await mgr.ctx.dispose();
    await emp.ctx.dispose();
    await admin.dispose();

    // The employee opens the Team Calendar from the nav and sees the absence.
    await uiSignIn(page, emp.user.email, emp.password);
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole('link', { name: /team calendar/i }).click();
    await expect(page).toHaveURL(/\/leave\/calendar$/);

    // The event renders with the requester's name (all created users are
    // "E2E User"), which appears nowhere else on this page.
    await expect(page.getByText(/E2E User/).first()).toBeVisible();
  });
});
