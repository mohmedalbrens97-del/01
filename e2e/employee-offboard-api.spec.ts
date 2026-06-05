import { test, expect, type APIRequestContext } from '@playwright/test';
import {
  adminApiContext,
  newApiContext,
  readyUserContext,
} from './helpers';

// API-level e2e for offboarding (soft-delete) an employee. Browser-less: drives
// the endpoints through Playwright request contexts with real session cookies.
// Covers the security-critical behaviour — RBAC, no self-offboard, session
// revocation + login block, the admin-only former view, and reactivation.

// Read the caller's own employee id (the 1:1 HR record) via the "me" alias.
async function myEmployeeId(ctx: APIRequestContext): Promise<string> {
  const res = await ctx.get('/api/employees/me');
  expect(res.ok(), `GET /employees/me failed: ${res.status()}`).toBeTruthy();
  const body = (await res.json()) as { id: string };
  return body.id;
}

test.describe('Employee offboarding endpoint', () => {
  test('admin offboards: status flips, sessions revoked, login blocked', async () => {
    const admin = await adminApiContext();
    const { ctx: userCtx, user, password } = await readyUserContext(
      admin,
      'employee',
    );
    const empId = await myEmployeeId(userCtx);

    const res = await admin.post(`/api/employees/${empId}/terminate`, {
      data: { terminationType: 'resignation', reason: 'Moving on.' },
    });
    expect(res.status(), await res.text()).toBe(200);
    const profile = (await res.json()) as {
      status: string;
      terminationType: string;
    };
    expect(profile.status).toBe('terminated');
    expect(profile.terminationType).toBe('resignation');

    // Their existing session is revoked — a protected call now fails.
    const afterRevoke = await userCtx.get('/api/employees/me');
    expect(afterRevoke.ok()).toBeFalsy();

    // And they can no longer sign back in (blocked at session creation).
    const relogin = await newApiContext();
    const signIn = await relogin.post('/api/auth/sign-in/email', {
      data: { email: user.email, password },
    });
    expect(signIn.ok()).toBeFalsy();

    await relogin.dispose();
    await userCtx.dispose();
    await admin.dispose();
  });

  test('a non-admin cannot offboard anyone (RBAC enforced server-side)', async () => {
    const admin = await adminApiContext();
    const target = await readyUserContext(admin, 'employee');
    const { ctx: managerCtx } = await readyUserContext(admin, 'manager');
    const targetId = await myEmployeeId(target.ctx);

    const attempt = await managerCtx.post(
      `/api/employees/${targetId}/terminate`,
      { data: { terminationType: 'resignation' } },
    );
    expect(attempt.status()).toBe(403);

    await managerCtx.dispose();
    await target.ctx.dispose();
    await admin.dispose();
  });

  test('an admin cannot offboard their own account', async () => {
    const admin = await adminApiContext();
    const adminEmpId = await myEmployeeId(admin);

    const res = await admin.post(`/api/employees/${adminEmpId}/terminate`, {
      data: { terminationType: 'other' },
    });
    expect(res.status()).toBe(403);
    await admin.dispose();
  });

  test('rejects a missing termination reason category', async () => {
    const admin = await adminApiContext();
    const { ctx: userCtx } = await readyUserContext(admin, 'employee');
    const empId = await myEmployeeId(userCtx);

    const res = await admin.post(`/api/employees/${empId}/terminate`, {
      data: { reason: 'no category given' },
    });
    expect(res.status()).toBe(400);

    await userCtx.dispose();
    await admin.dispose();
  });

  test('former-employees view is admin-only and hides them from the active list', async () => {
    const admin = await adminApiContext();
    const { ctx: userCtx } = await readyUserContext(admin, 'employee');
    const { ctx: managerCtx } = await readyUserContext(admin, 'manager');
    const empId = await myEmployeeId(userCtx);

    // Give them a unique job title so the directory search can find exactly them.
    const jobTitle = `Offboard-${Date.now()}`;
    const patch = await admin.patch(`/api/employees/${empId}`, {
      data: { jobTitle },
    });
    expect(patch.ok(), await patch.text()).toBeTruthy();

    // Present in the active directory before offboarding.
    const before = await admin.get(`/api/employees?q=${jobTitle}`);
    const beforeBody = (await before.json()) as { data: { id: string }[] };
    expect(beforeBody.data.some((e) => e.id === empId)).toBeTruthy();

    const term = await admin.post(`/api/employees/${empId}/terminate`, {
      data: { terminationType: 'redundancy' },
    });
    expect(term.status()).toBe(200);

    // Gone from the default (active) directory.
    const activeAfter = await admin.get(`/api/employees?q=${jobTitle}`);
    const activeBody = (await activeAfter.json()) as { data: { id: string }[] };
    expect(activeBody.data.some((e) => e.id === empId)).toBeFalsy();

    // Present in the admin's terminated view.
    const formerView = await admin.get(
      `/api/employees?q=${jobTitle}&status=terminated`,
    );
    const formerBody = (await formerView.json()) as { data: { id: string }[] };
    expect(formerBody.data.some((e) => e.id === empId)).toBeTruthy();

    // A manager may not request the terminated view.
    const managerFormer = await managerCtx.get(
      '/api/employees?status=terminated',
    );
    expect(managerFormer.status()).toBe(403);

    await managerCtx.dispose();
    await userCtx.dispose();
    await admin.dispose();
  });

  test('reactivation restores the active status and re-enables login', async () => {
    const admin = await adminApiContext();
    const { ctx: userCtx, user, password } = await readyUserContext(
      admin,
      'employee',
    );
    const empId = await myEmployeeId(userCtx);
    await userCtx.dispose();

    const term = await admin.post(`/api/employees/${empId}/terminate`, {
      data: { terminationType: 'dismissal' },
    });
    expect(term.status()).toBe(200);

    const react = await admin.post(`/api/employees/${empId}/reactivate`);
    expect(react.status(), await react.text()).toBe(200);
    const profile = (await react.json()) as { status: string };
    expect(profile.status).toBe('active');

    // They can sign in again, and their session works on a protected route.
    const relogin = await newApiContext();
    const signIn = await relogin.post('/api/auth/sign-in/email', {
      data: { email: user.email, password },
    });
    expect(signIn.ok(), `re-login failed: ${signIn.status()}`).toBeTruthy();
    const me = await relogin.get('/api/employees/me');
    expect(me.ok()).toBeTruthy();

    await relogin.dispose();
    await admin.dispose();
  });
});
