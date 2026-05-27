import { createAccessControl } from 'better-auth/plugins/access';
import { defaultStatements } from 'better-auth/plugins/admin/access';

/**
 * Least-privilege access control for the Better Auth admin plugin.
 *
 * The admin plugin auto-mounts a full admin REST surface at `/api/auth/admin/*`
 * — set-role, impersonate-user, set-password, ban-user, remove-user, etc. We do
 * NOT use any of it: every account operation flows through our own guarded
 * `POST /api/admin/users` route (see routes/admin.ts), which writes Prisma
 * directly.
 *
 * Left at the plugin default, the `admin` role would hold ALL of those
 * permissions, leaving the dangerous endpoints live — most notably
 * impersonate-user, which would let any admin silently act as any employee in a
 * system full of HR/PII data, and set-password, which would bypass our
 * temp-password + force-change flow. Here we redefine the roles to the minimum:
 * `admin` may only `create` and `list` users (the two operations we might ever
 * route through the plugin); non-admin roles get nothing. Every other admin
 * endpoint then returns 403 to everyone — including admins.
 *
 * Locked by test/permissions.test.ts so a future change to the roles/`ac`
 * config can't silently re-open the surface.
 */
export const ac = createAccessControl(defaultStatements);

export const adminRole = ac.newRole({
  user: ['create', 'list'],
});

// Managers approve leave (a later module); they are never user-administrators.
// Employees have no admin capabilities. Both get an empty permission set.
export const managerRole = ac.newRole({});
export const employeeRole = ac.newRole({});

export const roles = {
  admin: adminRole,
  manager: managerRole,
  employee: employeeRole,
};
