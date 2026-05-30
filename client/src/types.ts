// Shared client data-shape interfaces. Declared here (not inline in the file that
// uses them) so the same object shapes can be imported anywhere they're needed.

// Single source of truth for roles: a const object whose props are accessed
// through the parent (Role.Admin) plus a matching union type, so role values are
// never hardcoded. Mirrors the server's roles (server/src/middleware/requireRole.ts).
export const Role = {
  Employee: 'employee',
  Manager: 'manager',
  Admin: 'admin',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

// Display label per role. Record<Role, string> is exhaustive: adding a role to
// Role forces a label here, and anything that derives from it (the CreateUser
// select options) updates automatically — no per-role JSX to maintain.
export const ROLE_LABELS: Record<Role, string> = {
  [Role.Employee]: 'Employee',
  [Role.Manager]: 'Manager',
  [Role.Admin]: 'Admin',
};

// Operation mode for mutation forms/flows. Same const-object + union pattern as
// Role. Only 'create' is exercised today (admin account creation); future
// edit/update screens reuse this instead of re-declaring the literals.
export const MutationMode = {
  Create: 'create',
  Update: 'update',
} as const;
export type MutationMode = (typeof MutationMode)[keyof typeof MutationMode];

// Request body for the self-service password change (POST /api/account/change-password).
export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

// Request body for admin account creation (POST /api/admin/users).
export interface CreateUserInput {
  name: string;
  email: string;
  role: Role;
}

// Response from admin account creation: the new user + the temp password to hand off.
export interface CreatedUserResponse {
  user: { id: string; email: string; name: string; role: Role };
  tempPassword: string;
}

// The created-account summary shown on the CreateUser page after success.
export interface CreatedUser {
  email: string;
  name: string;
  role: Role;
  tempPassword: string;
}
