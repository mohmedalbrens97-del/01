import { test, expect, type APIRequestContext } from '@playwright/test';
import { adminApiContext, readyUserContext } from './helpers';

// API-level integration for leave balances (Phase 3, Step 3). Same style as
// leaves-api.spec.ts. Covers auto-seeding from defaults, admin allocation edits
// (persisted + guarded), and the view-access (IDOR) rules.

const CURRENT_YEAR = new Date().getFullYear();

// An employee's own Employee.id (the :employeeId the balance routes expect).
async function ownEmployeeId(ctx: APIRequestContext): Promise<string> {
  const res = await ctx.get('/api/employees/me');
  expect(res.ok(), `GET /employees/me failed: ${res.status()}`).toBeTruthy();
  return (await res.json()).id as string;
}

function findBalance(body: { balances: Array<{ leaveType: { name: string } }> }, name: string) {
  return body.balances.find((b) => b.leaveType.name === name);
}

test.describe('Leave balances API', () => {
  test('own balance auto-seeds from each type default with used 0', async () => {
    const admin = await adminApiContext();
    const { ctx } = await readyUserContext(admin, 'employee');

    const res = await ctx.get('/api/leaves/balance');
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.year).toBe(CURRENT_YEAR);

    // Seeded types: Annual (20) and Sick (10); used starts at 0.
    const annual = findBalance(body, 'Annual');
    expect(annual).toMatchObject({ allocated: 20, used: 0, available: 20 });
    const sick = findBalance(body, 'Sick');
    expect(sick).toMatchObject({ allocated: 10, used: 0, available: 10 });

    await ctx.dispose();
    await admin.dispose();
  });

  test('admin sets an allocation and it persists', async () => {
    const admin = await adminApiContext();
    const employee = await readyUserContext(admin, 'employee');
    const empId = await ownEmployeeId(employee.ctx);

    // Find the Annual type id from the employee's own balance.
    const before = await employee.ctx.get('/api/leaves/balance');
    const annualId = findBalance(await before.json(), 'Annual')!.leaveType.id;

    const patch = await admin.patch(`/api/leaves/balance/${empId}`, {
      data: { leaveTypeId: annualId, year: CURRENT_YEAR, allocated: 30 },
    });
    expect(patch.status(), await patch.text()).toBe(200);
    expect(findBalance(await patch.json(), 'Annual')).toMatchObject({
      allocated: 30,
    });

    // A subsequent read (which lazily upserts) must NOT reset it to the default.
    const after = await employee.ctx.get('/api/leaves/balance');
    expect(findBalance(await after.json(), 'Annual')).toMatchObject({
      allocated: 30,
      available: 30,
    });

    await employee.ctx.dispose();
    await admin.dispose();
  });

  test('admin cannot adjust a non-current year (400)', async () => {
    const admin = await adminApiContext();
    const employee = await readyUserContext(admin, 'employee');
    const empId = await ownEmployeeId(employee.ctx);
    const annualId = findBalance(
      await (await employee.ctx.get('/api/leaves/balance')).json(),
      'Annual',
    )!.leaveType.id;

    const patch = await admin.patch(`/api/leaves/balance/${empId}`, {
      data: { leaveTypeId: annualId, year: CURRENT_YEAR - 1, allocated: 25 },
    });
    expect(patch.status()).toBe(400);

    await employee.ctx.dispose();
    await admin.dispose();
  });

  test('a non-admin cannot set an allocation (403)', async () => {
    const admin = await adminApiContext();
    const employee = await readyUserContext(admin, 'employee');
    const empId = await ownEmployeeId(employee.ctx);
    const annualId = findBalance(
      await (await employee.ctx.get('/api/leaves/balance')).json(),
      'Annual',
    )!.leaveType.id;

    const patch = await employee.ctx.patch(`/api/leaves/balance/${empId}`, {
      data: { leaveTypeId: annualId, year: CURRENT_YEAR, allocated: 25 },
    });
    expect(patch.status()).toBe(403);

    await employee.ctx.dispose();
    await admin.dispose();
  });

  test('rejects an out-of-range allocation (400)', async () => {
    const admin = await adminApiContext();
    const employee = await readyUserContext(admin, 'employee');
    const empId = await ownEmployeeId(employee.ctx);
    const annualId = findBalance(
      await (await employee.ctx.get('/api/leaves/balance')).json(),
      'Annual',
    )!.leaveType.id;

    const patch = await admin.patch(`/api/leaves/balance/${empId}`, {
      data: { leaveTypeId: annualId, year: CURRENT_YEAR, allocated: 999 },
    });
    expect(patch.status()).toBe(400);

    await employee.ctx.dispose();
    await admin.dispose();
  });

  test('manager sees a direct report; non-report and peers are forbidden', async () => {
    const admin = await adminApiContext();
    const manager = await readyUserContext(admin, 'manager');
    const report = await readyUserContext(admin, 'employee');
    const other = await readyUserContext(admin, 'employee');

    const managerEmpId = await ownEmployeeId(manager.ctx);
    const reportEmpId = await ownEmployeeId(report.ctx);
    const otherEmpId = await ownEmployeeId(other.ctx);

    // Admin assigns the report's manager.
    const assign = await admin.patch(`/api/employees/${reportEmpId}`, {
      data: { managerId: managerEmpId },
    });
    expect(assign.status(), await assign.text()).toBe(200);

    // Manager may view their report's balance...
    const ok = await manager.ctx.get(`/api/leaves/balance/${reportEmpId}`);
    expect(ok.status()).toBe(200);

    // ...but not a non-report's.
    const denied = await manager.ctx.get(`/api/leaves/balance/${otherEmpId}`);
    expect(denied.status()).toBe(403);

    // A plain employee can't view another employee's balance either.
    const empDenied = await report.ctx.get(`/api/leaves/balance/${otherEmpId}`);
    expect(empDenied.status()).toBe(403);

    await manager.ctx.dispose();
    await report.ctx.dispose();
    await other.ctx.dispose();
    await admin.dispose();
  });
});
