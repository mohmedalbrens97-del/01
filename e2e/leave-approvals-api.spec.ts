import { test, expect, type APIRequestContext } from '@playwright/test';
import { adminApiContext, readyUserContext } from './helpers';

// API-level integration for the approval queue + decide endpoints (Phase 3,
// Step 4). The security-critical properties live here: record-level authority
// (approver↔requester) beyond the route role gate, queue scoping by role, the
// transactional balance deduction on approval, and the double-decision guard.

async function firstLeaveTypeId(ctx: APIRequestContext): Promise<string> {
  const res = await ctx.get('/api/leave-types');
  expect(res.ok(), `list leave types failed: ${res.status()}`).toBeTruthy();
  const types = (await res.json()) as Array<{ id: string }>;
  expect(types.length, 'seed should provide leave types').toBeGreaterThan(0);
  return types[0].id;
}

// The caller's own Employee.id (distinct from the User id) — the manager
// relationship and balance routes are keyed on Employee rows.
async function myEmployeeId(ctx: APIRequestContext): Promise<string> {
  const res = await ctx.get('/api/employees/me');
  expect(res.ok(), `read own profile failed: ${res.status()}`).toBeTruthy();
  return (await res.json()).id as string;
}

// Mon 2026-06-01 → Fri 2026-06-05 = 5 working days. Returns the request id.
async function submitWeek(
  ctx: APIRequestContext,
  leaveTypeId: string,
): Promise<string> {
  const res = await ctx.post('/api/leaves', {
    data: { leaveTypeId, startDate: '2026-06-01', endDate: '2026-06-05' },
  });
  expect(res.status(), await res.text()).toBe(201);
  return (await res.json()).id as string;
}

// Days already used for (employee, type) in the current year (0 if untouched).
async function usedDays(
  ctx: APIRequestContext,
  employeeId: string,
  leaveTypeId: string,
): Promise<number> {
  const res = await ctx.get(`/api/leaves/balance/${employeeId}`);
  expect(res.ok(), `read balance failed: ${res.status()}`).toBeTruthy();
  const { balances } = (await res.json()) as {
    balances: Array<{ leaveType: { id: string }; used: number }>;
  };
  return balances.find((b) => b.leaveType.id === leaveTypeId)?.used ?? 0;
}

// Provision a manager and a direct-report employee, wiring the relationship
// through the real admin edit endpoint.
async function managerWithReport(admin: APIRequestContext) {
  const mgr = await readyUserContext(admin, 'manager');
  const emp = await readyUserContext(admin, 'employee');
  const mgrId = await myEmployeeId(mgr.ctx);
  const empId = await myEmployeeId(emp.ctx);
  const patch = await admin.patch(`/api/employees/${empId}`, {
    data: { managerId: mgrId },
  });
  expect(patch.ok(), `set manager failed: ${await patch.text()}`).toBeTruthy();
  return { mgr, emp, empId };
}

test.describe('Leave approvals API', () => {
  test("a manager approves their report's request and the balance is deducted", async () => {
    const admin = await adminApiContext();
    const { mgr, emp, empId } = await managerWithReport(admin);
    const leaveTypeId = await firstLeaveTypeId(emp.ctx);
    const id = await submitWeek(emp.ctx, leaveTypeId);

    const before = await usedDays(admin, empId, leaveTypeId);

    // The request shows up in the manager's queue.
    const queue = await mgr.ctx.get('/api/leaves/approvals');
    expect(queue.ok()).toBeTruthy();
    const qBody = await queue.json();
    expect(qBody.data.some((r: { id: string }) => r.id === id)).toBeTruthy();

    const decide = await mgr.ctx.post(`/api/leaves/${id}/decision`, {
      data: { decision: 'approved' },
    });
    expect(decide.status(), await decide.text()).toBe(200);
    const decided = await decide.json();
    expect(decided.status).toBe('approved');
    expect(decided.decidedAt).not.toBeNull();
    expect(decided.employee.name).toBeTruthy();

    expect(await usedDays(admin, empId, leaveTypeId)).toBe(before + 5);

    await mgr.ctx.dispose();
    await emp.ctx.dispose();
    await admin.dispose();
  });

  test('a rejection records the reason and does not deduct the balance', async () => {
    const admin = await adminApiContext();
    const { mgr, emp, empId } = await managerWithReport(admin);
    const leaveTypeId = await firstLeaveTypeId(emp.ctx);
    const id = await submitWeek(emp.ctx, leaveTypeId);

    const decide = await mgr.ctx.post(`/api/leaves/${id}/decision`, {
      data: { decision: 'rejected', note: 'Coverage gap that week.' },
    });
    expect(decide.status(), await decide.text()).toBe(200);
    const decided = await decide.json();
    expect(decided.status).toBe('rejected');
    expect(decided.decisionNote).toBe('Coverage gap that week.');

    expect(await usedDays(admin, empId, leaveTypeId)).toBe(0);

    await mgr.ctx.dispose();
    await emp.ctx.dispose();
    await admin.dispose();
  });

  test("an admin may decide a manager's own request (admin-only authority)", async () => {
    const admin = await adminApiContext();
    const mgr = await readyUserContext(admin, 'manager');
    const leaveTypeId = await firstLeaveTypeId(mgr.ctx);
    const id = await submitWeek(mgr.ctx, leaveTypeId);

    const decide = await admin.post(`/api/leaves/${id}/decision`, {
      data: { decision: 'approved' },
    });
    expect(decide.status(), await decide.text()).toBe(200);
    expect((await decide.json()).status).toBe('approved');

    await mgr.ctx.dispose();
    await admin.dispose();
  });

  test('an employee cannot reach the decide endpoint (route role gate)', async () => {
    const admin = await adminApiContext();
    const emp = await readyUserContext(admin, 'employee');
    const leaveTypeId = await firstLeaveTypeId(emp.ctx);
    const id = await submitWeek(emp.ctx, leaveTypeId);

    const res = await emp.ctx.post(`/api/leaves/${id}/decision`, {
      data: { decision: 'approved' },
    });
    expect(res.status()).toBe(403);

    await emp.ctx.dispose();
    await admin.dispose();
  });

  test('a manager cannot decide an employee who is not their report', async () => {
    const admin = await adminApiContext();
    // Unrelated manager — never set as this employee's manager.
    const mgr = await readyUserContext(admin, 'manager');
    const emp = await readyUserContext(admin, 'employee');
    const leaveTypeId = await firstLeaveTypeId(emp.ctx);
    const id = await submitWeek(emp.ctx, leaveTypeId);

    const res = await mgr.ctx.post(`/api/leaves/${id}/decision`, {
      data: { decision: 'approved' },
    });
    expect(res.status()).toBe(403);

    // The request is untouched — still pending in the employee's history.
    const mine = await emp.ctx.get('/api/leaves/mine');
    expect((await mine.json()).data[0].status).toBe('pending');

    await mgr.ctx.dispose();
    await emp.ctx.dispose();
    await admin.dispose();
  });

  test('nobody may decide their own request', async () => {
    const admin = await adminApiContext();
    const mgr = await readyUserContext(admin, 'manager');
    const leaveTypeId = await firstLeaveTypeId(mgr.ctx);
    const id = await submitWeek(mgr.ctx, leaveTypeId);

    // The manager passes the route role gate but is the owner — record-level 403.
    const res = await mgr.ctx.post(`/api/leaves/${id}/decision`, {
      data: { decision: 'approved' },
    });
    expect(res.status()).toBe(403);

    await mgr.ctx.dispose();
    await admin.dispose();
  });

  test('the queue is scoped: a manager sees only their reports; an admin sees all', async () => {
    const admin = await adminApiContext();
    const { mgr, emp } = await managerWithReport(admin);
    const other = await readyUserContext(admin, 'employee'); // no manager set
    const leaveTypeId = await firstLeaveTypeId(emp.ctx);

    const reportId = await submitWeek(emp.ctx, leaveTypeId);
    const otherId = await submitWeek(other.ctx, leaveTypeId);

    const mgrQueue = await (await mgr.ctx.get('/api/leaves/approvals')).json();
    const mgrIds = mgrQueue.data.map((r: { id: string }) => r.id);
    expect(mgrIds).toContain(reportId);
    expect(mgrIds).not.toContain(otherId);

    const adminQueue = await (await admin.get('/api/leaves/approvals')).json();
    const adminIds = adminQueue.data.map((r: { id: string }) => r.id);
    expect(adminIds).toEqual(expect.arrayContaining([reportId, otherId]));

    await mgr.ctx.dispose();
    await emp.ctx.dispose();
    await other.ctx.dispose();
    await admin.dispose();
  });

  test('a second decision on an already-decided request is a 409', async () => {
    const admin = await adminApiContext();
    const { mgr, emp } = await managerWithReport(admin);
    const leaveTypeId = await firstLeaveTypeId(emp.ctx);
    const id = await submitWeek(emp.ctx, leaveTypeId);

    const first = await mgr.ctx.post(`/api/leaves/${id}/decision`, {
      data: { decision: 'approved' },
    });
    expect(first.status()).toBe(200);

    const second = await mgr.ctx.post(`/api/leaves/${id}/decision`, {
      data: { decision: 'rejected', note: 'changed my mind' },
    });
    expect(second.status()).toBe(409);
    expect((await second.json()).error).toBe('CONFLICT');

    await mgr.ctx.dispose();
    await emp.ctx.dispose();
    await admin.dispose();
  });
});
