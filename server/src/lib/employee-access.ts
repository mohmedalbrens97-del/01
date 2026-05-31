/**
 * Employee Records access control — pure, dependency-free so the security
 * invariants can be unit-tested without a database (see test/employee-access.test.ts),
 * the same approach as user-fields.ts.
 *
 * Two independent decisions live here:
 *   1. Which fields a caller may EDIT on a record (split edit rights).
 *   2. Whether a caller may VIEW the detail (contact/job) fields of a record.
 *
 * Routes never trust the client: these resolvers run server-side in the service.
 */

// Basic info — the employee may edit their own. `image` is the photo (a URL on
// the User row; no file upload in MVP).
export const SELF_EDITABLE_FIELDS = ['name', 'phone', 'image'] as const;

// Job/identity fields — Admin only. `email` is the login identity, so it is
// Admin-controlled too. `role` is intentionally absent: it is set at account
// creation and never edited through this endpoint.
export const ADMIN_ONLY_FIELDS = [
  'email',
  'jobTitle',
  'departmentId',
  'managerId',
  'hireDate',
  'contractType',
] as const;

export const ALL_EDITABLE_FIELDS = [
  ...SELF_EDITABLE_FIELDS,
  ...ADMIN_ONLY_FIELDS,
] as const;

export type EditableField = (typeof ALL_EDITABLE_FIELDS)[number];

/**
 * The set of fields this caller is allowed to write on the target record.
 * - Admin: every editable field.
 * - The record's own user: basic fields only.
 * - Anyone else (e.g. a manager viewing a report): nothing — empty set means
 *   "you cannot edit this record at all", which the service turns into a 403.
 */
export function editableEmployeeFields(ctx: {
  role: string;
  isSelf: boolean;
}): Set<EditableField> {
  if (ctx.role === 'admin') return new Set(ALL_EDITABLE_FIELDS);
  if (ctx.isSelf) return new Set(SELF_EDITABLE_FIELDS);
  return new Set();
}

/**
 * Whether the caller may see a record's detail fields (email, phone, hire date,
 * contract type, manager). Everyone who may view the profile sees the basic
 * fields; detail is limited to the person themselves, their manager, and Admins.
 */
export function canViewEmployeeDetail(ctx: {
  role: string;
  isSelf: boolean;
  isManager: boolean;
}): boolean {
  return ctx.role === 'admin' || ctx.isSelf || ctx.isManager;
}

/**
 * Whether the caller may view a record's profile at all. Admins and Managers
 * may browse anyone; a plain Employee may only view their own record.
 */
export function canViewEmployeeProfile(ctx: {
  role: string;
  isSelf: boolean;
}): boolean {
  return ctx.role === 'admin' || ctx.role === 'manager' || ctx.isSelf;
}
