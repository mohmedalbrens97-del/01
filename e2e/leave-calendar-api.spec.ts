import { test, expect, type APIRequestContext } from '@playwright/test';
import { adminApiContext, readyUserContext } from './helpers';

// API-level integration for the team calendar (Phase 3, Step 5). The
// security/privacy-critical properties live here: only APPROVED absences are
// returned, the payload exposes a name + leave type but never the reason or the
// requester's role, and EVERY role (including a plain employee) can read it.

async function firstLeaveTypeId(ctx: APIRequestContext): Promise<string> {
  const res = await ctx.get('/api/leave-types');
  expect(res.ok(), `list leave types failed: ${res.status()}`).toBeTruthy();
  const types = (await res.json()) as Array<{ id: string }>;
  expect(types.length, 'seed should provide leave types').toBeGreaterThan(0);
  return types[0].id;
}

async function myEmployeeId(ctx: APIRequestContext): Promise<string> {
  const res = await ctx.get('/api/employees/me');
  expect(res.ok(), `read own profile failed: ${res.status()}`).toBeTruthy();
  return (await res.json()).id as string;
}

// Provision a manager and a direct-report employee, wiring the relationship
// through the real admin edit endpoint (so the manager can decide the report's
// requests).
async function managerWithReport(admin: APIRequestContext) {
  const mgr = await readyUserContext(admin, 'manager');
  const emp = await readyUserContext(admin, 'employee');
  const empId = await myEmployeeId(emp.ctx);
  const patch = await admin.patch(`/api/employees/${empId}`, {
    data: { managerId: await myEmployeeId(mgr.ctx) },
  });
  expect(patch.ok(), `set manager failed: ${await patch.text()}`).toBeTruthy();
  return { mgr, emp };
}

async function submitRange(
  ctx: APIRequestContext,
  leaveTypeId: string,
  startDate: string,
  endDate: string,
  reason?: string,
): Promise<string> {
  const res = await ctx.post('/api/leaves', {
    data: { leaveTypeId, startDate, endDate, ...(reason ? { reason } : {}) },
  });
  expect(res.status(), await res.text()).toBe(201);
  return (await res.json()).id as string;
}

async function decide(
  mgrCtx: APIRequestContext,
  id: string,
  decision: 'approved' | 'rejected',
  note?: string,
): Promise<void> {
  const res = await mgrCtx.post(`/api/leaves/${id}/decision`, {
    data: { decision, ...(note ? { note } : {}) },
  });
  expect(res.status(), await res.text()).toBe(200);
}

type CalendarEvent = {
  id: string;
  employee: { id: string; name: string };
  leaveType: { id: string; name: string };
  reason?: unknown;
};

async function calendar(
  ctx: APIRequestContext,
  from: string,
  to: string,
) {
  const res = await ctx.get('/api/leaves/calendar', { params: { from, to } });
  return res;
}

test.describe('Team calendar API', () => {
  test('shows approved absences with name + type, but not pending/rejected, and never the reason', async () => {
    const admin = await adminApiContext();
    const { mgr, emp } = await managerWithReport(admin);
    const leaveTypeId = await firstLeaveTypeId(emp.ctx);

    // Approved (will appear), with a reason that must NOT be exposed.
    const approvedId = await submitRange(
      emp.ctx,
      leaveTypeId,
      '2026-06-01',
      '2026-06-05',
      'Beach week',
    );
    await decide(mgr.ctx, approvedId, 'approved');

    // Rejected (must NOT appear) — non-overlapping with the approved range.
    const rejectedId = await submitRange(
      emp.ctx,
      leaveTypeId,
      '2026-06-15',
      '2026-06-17',
    );
    await decide(mgr.ctx, rejectedId, 'rejected', 'Coverage gap.');

    // Pending from an unrelated employee (must NOT appear).
    const other = await readyUserContext(admin, 'employee');
    const pendingId = await submitRange(
      other.ctx,
      leaveTypeId,
      '2026-06-22',
      '2026-06-24',
    );

    const res = await calendar(emp.ctx, '2026-06-01', '2026-06-30');
    expect(res.ok(), await res.text()).toBeTruthy();
    const body = (await res.json()) as { events: CalendarEvent[] };
    const ids = body.events.map((e) => e.id);

    expect(ids).toContain(approvedId);
    expect(ids).not.toContain(rejectedId);
    expect(ids).not.toContain(pendingId);

    const ev = body.events.find((e) => e.id === approvedId)!;
    expect(ev.employee.name).toBeTruthy();
    expect(ev.leaveType.name).toBeTruthy();
    // Privacy boundary: the sensitive reason and the requester role never leak.
    expect(ev).not.toHaveProperty('reason');
    expect(ev.employee).not.toHaveProperty('role');
    expect(JSON.stringify(ev)).not.toContain('Beach week');

    // Tidy up the still-pending request so it doesn't pile up in the shared dev
    // DB (the approval queue is paginated; stray pending rows skew other specs).
    await other.ctx.delete(`/api/leaves/${pendingId}`);

    await other.ctx.dispose();
    await mgr.ctx.dispose();
    await emp.ctx.dispose();
    await admin.dispose();
  });

  test('a plain employee may read the calendar (visible to all roles)', async () => {
    const admin = await adminApiContext();
    const emp = await readyUserContext(admin, 'employee');

    const res = await calendar(emp.ctx, '2026-06-01', '2026-06-30');
    expect(res.status()).toBe(200);
    expect((await res.json()).events).toBeInstanceOf(Array);

    await emp.ctx.dispose();
    await admin.dispose();
  });

  test('a reversed window is rejected (400)', async () => {
    const admin = await adminApiContext();
    const emp = await readyUserContext(admin, 'employee');

    const res = await calendar(emp.ctx, '2026-06-30', '2026-06-01');
    expect(res.status()).toBe(400);

    await emp.ctx.dispose();
    await admin.dispose();
  });
});
