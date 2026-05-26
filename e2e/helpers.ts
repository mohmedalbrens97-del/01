import { request, expect, type APIRequestContext } from '@playwright/test';

// The API origin (separate from the Vite client on :5173). Better Auth's
// origin/CSRF check trusts requests whose Origin matches its own baseURL, so we
// set it explicitly on these non-browser request contexts.
export const API_URL = 'http://localhost:3000';

// Seeded by the global setup (`npm run seed`); matches server/.env SEED_ADMIN_*.
export const ADMIN_EMAIL = 'admin@example.com';
export const ADMIN_PASSWORD = 'Passw0rd!23';

export interface CreatedUser {
  id: string;
  email: string;
  role: string;
  tempPassword: string;
}

// A bare API request context (cookies persist across calls within it).
export async function newApiContext(): Promise<APIRequestContext> {
  return request.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: { origin: API_URL },
  });
}

// A request context already signed in as the seeded admin.
export async function adminApiContext(): Promise<APIRequestContext> {
  const ctx = await newApiContext();
  const res = await ctx.post('/api/auth/sign-in/email', {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  expect(res.ok(), `admin sign-in failed: ${res.status()}`).toBeTruthy();
  return ctx;
}

// Creates a fresh account through the real admin endpoint and returns its
// credentials. A unique email per call keeps tests independent and repeatable —
// no shared fixture to reset between runs.
export async function createUserViaApi(
  adminCtx: APIRequestContext,
  role: 'admin' | 'manager' | 'employee' = 'employee',
): Promise<CreatedUser> {
  const email = `e2e.${role}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`;
  const res = await adminCtx.post('/api/admin/users', {
    data: { name: 'E2E User', email, role },
  });
  expect(res.status(), `create-user failed: ${await res.text()}`).toBe(201);
  const body = (await res.json()) as {
    user: { id: string; email: string; role: string };
    tempPassword: string;
  };
  return {
    id: body.user.id,
    email: body.user.email,
    role: body.user.role,
    tempPassword: body.tempPassword,
  };
}
