import { test, expect, type APIRequestContext } from '@playwright/test';
import { adminApiContext, newApiContext, readyUserContext } from './helpers';

// API-level integration for self-service leave (Phase 3, Step 2). Exercises the
// endpoints through real HTTP + sessions, the same style as
// admin-create-user.spec.ts. The security-critical properties (IDOR scoping,
// overlap rejection, ownership on cancel) live here.

// Pick an active leave type id the signed-in user can file against.
async function firstLeaveTypeId(ctx: APIRequestContext): Promise<string> {
  const res = await ctx.get('/api/leave-types');
  expect(res.ok(), `list leave types failed: ${res.status()}`).toBeTruthy();
  const types = (await res.json()) as Array<{ id: string }>;
  expect(types.length, 'seed should provide leave types').toBeGreaterThan(0);
  return types[0].id;
}

test.describe('Leave requests API', () => {
  test('employee creates a request and sees it in their history', async () => {
    const admin = await adminApiContext();
    const { ctx } = await readyUserContext(admin, 'employee');
    const leaveTypeId = await firstLeaveTypeId(ctx);

    // Mon 2026-06-01 → Fri 2026-06-05 = 5 working days.
    const create = await ctx.post('/api/leaves', {
      data: { leaveTypeId, startDate: '2026-06-01', endDate: '2026-06-05' },
    });
    expect(create.status(), await create.text()).toBe(201);
    const created = await create.json();
    expect(created.status).toBe('pending');
    expect(created.workingDays).toBe(5);
    // The DTO must not leak decision/internal columns.
    expect(created).not.toHaveProperty('employeeId');
    expect(created).not.toHaveProperty('approverId');

    const mine = await ctx.get('/api/leaves/mine');
    expect(mine.ok()).toBeTruthy();
    const body = await mine.json();
    expect(body.total).toBe(1);
    expect(body.data[0].id).toBe(created.id);

    await ctx.dispose();
    await admin.dispose();
  });

  test('rejects a second request that overlaps an existing one (409)', async () => {
    const admin = await adminApiContext();
    const { ctx } = await readyUserContext(admin, 'employee');
    const leaveTypeId = await firstLeaveTypeId(ctx);

    const first = await ctx.post('/api/leaves', {
      data: { leaveTypeId, startDate: '2026-06-01', endDate: '2026-06-05' },
    });
    expect(first.status()).toBe(201);

    const overlap = await ctx.post('/api/leaves', {
      data: { leaveTypeId, startDate: '2026-06-04', endDate: '2026-06-08' },
    });
    expect(overlap.status()).toBe(409);
    expect((await overlap.json()).error).toBe('LEAVE_OVERLAP');

    await ctx.dispose();
    await admin.dispose();
  });

  test('owner can cancel a pending request; it then disappears', async () => {
    const admin = await adminApiContext();
    const { ctx } = await readyUserContext(admin, 'employee');
    const leaveTypeId = await firstLeaveTypeId(ctx);

    const create = await ctx.post('/api/leaves', {
      data: { leaveTypeId, startDate: '2026-06-01', endDate: '2026-06-03' },
    });
    const { id } = await create.json();

    const del = await ctx.delete(`/api/leaves/${id}`);
    expect(del.status()).toBe(204);

    const mine = await ctx.get('/api/leaves/mine');
    expect((await mine.json()).total).toBe(0);

    await ctx.dispose();
    await admin.dispose();
  });

  test("a user cannot see or cancel another user's requests", async () => {
    const admin = await adminApiContext();
    const alice = await readyUserContext(admin, 'employee');
    const bob = await readyUserContext(admin, 'employee');
    const leaveTypeId = await firstLeaveTypeId(alice.ctx);

    const create = await alice.ctx.post('/api/leaves', {
      data: { leaveTypeId, startDate: '2026-06-01', endDate: '2026-06-02' },
    });
    const { id } = await create.json();

    // Bob's history is empty — Alice's request is scoped to Alice.
    const bobMine = await bob.ctx.get('/api/leaves/mine');
    expect((await bobMine.json()).total).toBe(0);

    // Bob cannot cancel Alice's request — 404 (not 403), so ids aren't enumerable.
    const bobCancel = await bob.ctx.delete(`/api/leaves/${id}`);
    expect(bobCancel.status()).toBe(404);

    // Alice's request is still there.
    const aliceMine = await alice.ctx.get('/api/leaves/mine');
    expect((await aliceMine.json()).total).toBe(1);

    await alice.ctx.dispose();
    await bob.ctx.dispose();
    await admin.dispose();
  });

  test('unauthenticated requests are rejected', async () => {
    const admin = await adminApiContext();
    const leaveTypeId = await firstLeaveTypeId(admin); // admin just to read types
    const anon = await newApiContext();

    const res = await anon.post('/api/leaves', {
      data: { leaveTypeId, startDate: '2026-06-01', endDate: '2026-06-02' },
    });
    expect(res.status()).toBe(401);

    await anon.dispose();
    await admin.dispose();
  });
});
