import { z } from 'zod';

// Employment lifecycle states — must match the Prisma `EmploymentStatus` enum.
export const EMPLOYMENT_STATUSES = ['active', 'terminated'] as const;

// Termination reason categories — must match the Prisma `TerminationType` enum.
export const TERMINATION_TYPES = [
  'resignation',
  'dismissal',
  'end_of_contract',
  'retirement',
  'redundancy',
  'other',
] as const;

// Directory list query. Paging is coerced from strings (query params) and
// capped so a caller can't request an unbounded page. `status` filters the
// directory: default 'active'; 'terminated' is the admin-only former-employees
// view (the service enforces the admin check).
export const listEmployeesQuerySchema = z.object({
  q: z.string().trim().max(100, 'Search is too long').optional(),
  departmentId: z.string().trim().min(1).optional(),
  status: z.enum(EMPLOYMENT_STATUSES).default('active'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;

// Profile edit. Every field is optional (PATCH semantics); nullable fields can
// be cleared by sending `null`. `.strict()` rejects unknown keys with a 400 —
// the role-based field gating (which *known* fields a caller may set) is then
// enforced in the service, separately from this shape check.
export const updateEmployeeSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
    email: z
      .string()
      .trim()
      .min(1, 'Email is required')
      .max(254, 'Email is too long')
      .pipe(z.email('Enter a valid email address')),
    phone: z.string().trim().max(30, 'Phone is too long').nullable(),
    image: z
      .string()
      .trim()
      .max(2048, 'URL is too long')
      .pipe(z.url('Enter a valid URL'))
      .nullable(),
    jobTitle: z.string().trim().max(100, 'Job title is too long').nullable(),
    departmentId: z.string().trim().min(1).nullable(),
    managerId: z.string().trim().min(1).nullable(),
    hireDate: z.coerce.date().nullable(),
    contractType: z
      .enum(['full_time', 'part_time', 'contract', 'intern'])
      .nullable(),
  })
  .partial()
  .strict();

export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;

// Offboard (soft-delete) an employee. A standard reason category is required; a
// free-text note is optional. `.strict()` rejects unknown keys. The status flip
// itself is server-controlled — never accepted from the profile-edit body.
export const terminateEmployeeSchema = z
  .object({
    terminationType: z.enum(TERMINATION_TYPES, {
      message: 'Select a reason',
    }),
    reason: z.string().trim().max(500, 'Reason is too long').optional(),
  })
  .strict();

export type TerminateEmployeeInput = z.infer<typeof terminateEmployeeSchema>;
