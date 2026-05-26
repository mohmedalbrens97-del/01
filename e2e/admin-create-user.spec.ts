import { test, expect } from '@playwright/test';
import { adminApiContext, createUserViaApi, newApiContext } from './helpers';

// API-level e2e for the admin create-user endpoint. Browser-less: drives the
// endpoint through Playwright request contexts with real session cookies.
test.describe('Admin create-user endpoint', () => {
  test('admin creates an account with a temp password and the correct role', async () => {
    const admin = await adminApiContext();
    const email = `e2e.create.${Date.now()}@example.com`;

    const res = await admin.post('/api/admin/users', {
      data: { name: 'Created Manager', email, role: 'manager' },
    });

    expect(res.status()).toBe(201);
    const body = (await res.json()) as {
      user: { id: string; email: string; name: string; role: string };
      tempPassword: string;
    };
    expect(body.user.email).toBe(email.toLowerCase());
    expect(body.user.role).toBe('manager');
    expect(typeof body.tempPassword).toBe('string');
    expect(body.tempPassword.length).toBeGreaterThanOrEqual(8);
    // The created user can actually sign in with the returned temp password.
    const userCtx = await newApiContext();
    const signIn = await userCtx.post('/api/auth/sign-in/email', {
      data: { email, password: body.tempPassword },
    });
    expect(signIn.ok()).toBeTruthy();
    await userCtx.dispose();
    await admin.dispose();
  });

  test('rejects a duplicate email', async () => {
    const admin = await adminApiContext();
    const email = `e2e.dupe.${Date.now()}@example.com`;

    const first = await admin.post('/api/admin/users', {
      data: { name: 'First', email, role: 'employee' },
    });
    expect(first.status()).toBe(201);

    const second = await admin.post('/api/admin/users', {
      data: { name: 'Second', email, role: 'employee' },
    });
    expect(second.status()).toBe(409);
    await admin.dispose();
  });

  test('rejects invalid input', async () => {
    const admin = await adminApiContext();
    const res = await admin.post('/api/admin/users', {
      data: { name: '', email: 'not-an-email', role: 'superuser' },
    });
    expect(res.status()).toBe(400);
    await admin.dispose();
  });

  test('a non-admin cannot create users (RBAC enforced server-side)', async () => {
    // Create an employee, clear their force-change flag (so we test RBAC rather
    // than the force-change guard), then confirm the admin endpoint is forbidden.
    const admin = await adminApiContext();
    const employee = await createUserViaApi(admin, 'employee');
    await admin.dispose();

    const emp = await newApiContext();
    const signIn = await emp.post('/api/auth/sign-in/email', {
      data: { email: employee.email, password: employee.tempPassword },
    });
    expect(signIn.ok()).toBeTruthy();

    const change = await emp.post('/api/account/change-password', {
      data: {
        currentPassword: employee.tempPassword,
        newPassword: 'EmpPassw0rd!1',
      },
    });
    expect(change.status()).toBe(200);

    const attempt = await emp.post('/api/admin/users', {
      data: {
        name: 'Nope',
        email: `e2e.nope.${Date.now()}@example.com`,
        role: 'employee',
      },
    });
    expect(attempt.status()).toBe(403);
    const body = (await attempt.json()) as { error: string };
    expect(body.error).toBe('Forbidden');
    await emp.dispose();
  });
});
