import { z } from 'zod';

// Leave Management (Phase 3, Step 2) — employee self-service requests. Mirrors
// the client form schema composed in client/src/hooks/useSubmitLeave.ts.

// The request lifecycle states — must match the Prisma `LeaveStatus` enum.
export const LEAVE_STATUSES = ['pending', 'approved', 'rejected'] as const;

// Create a request. `.strict()` rejects unknown keys with a 400. Dates are
// coerced (JSON sends strings); the range rule is validated here so the service
// can assume start <= end. `employeeId` is intentionally NOT accepted from the
// body — the service derives it from the session (IDOR defense).
export const createLeaveRequestSchema = z
  .object({
    leaveTypeId: z.string().trim().min(1, 'Select a leave type'),
    startDate: z.coerce.date({ message: 'Enter a valid start date' }),
    endDate: z.coerce.date({ message: 'Enter a valid end date' }),
    reason: z.string().trim().max(500, 'Reason is too long').optional(),
  })
  .strict()
  .refine((v) => v.startDate <= v.endDate, {
    message: 'End date cannot be before the start date',
    path: ['endDate'],
  });

// GET /api/leaves/mine — optional status filter + capped paging (coerced from
// query strings, same shape as the employee directory list).
export const listMyLeaveQuerySchema = z.object({
  status: z.enum(LEAVE_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// GET balance query. `year` omitted ⇒ the service defaults to the current year.
export const balanceQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

// PATCH balance (admin). Sets the granted days for one type/year. The
// current-year-only restriction is enforced in the service (it needs the clock).
export const setAllowanceSchema = z
  .object({
    leaveTypeId: z.string().trim().min(1, 'Select a leave type'),
    year: z.coerce.number().int().min(2000).max(2100),
    allocated: z.coerce
      .number()
      .int('Use whole days')
      .min(0, 'Cannot be negative')
      .max(365, 'Too large'),
  })
  .strict();

// Approval queue (Step 4) — capped paging, same shape as the directory list.
export const approvalQueueQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// Decide a request (Step 4). A rejection must carry a reason; an approval note
// is optional. `.strict()` rejects unknown keys.
export const DECISIONS = ['approved', 'rejected'] as const;

export const decideLeaveRequestSchema = z
  .object({
    decision: z.enum(DECISIONS),
    note: z.string().trim().max(500, 'Note is too long').optional(),
  })
  .strict()
  .refine((v) => v.decision !== 'rejected' || !!v.note?.length, {
    message: 'A reason is required when rejecting',
    path: ['note'],
  });

// GET /api/leaves/calendar (Step 5) — the visible window for the team calendar.
// Both bounds are required; the service returns approved requests overlapping
// [from, to]. The range cap bounds the result set (the pagination-cap equivalent
// for a date-ranged read) so a hand-crafted request can't scan the whole table.
const MAX_CALENDAR_RANGE_MS = 366 * 24 * 60 * 60 * 1000;

export const teamCalendarQuerySchema = z
  .object({
    from: z.coerce.date({ message: 'Enter a valid start date' }),
    to: z.coerce.date({ message: 'Enter a valid end date' }),
  })
  .strict()
  .refine((v) => v.from <= v.to, {
    message: 'End date cannot be before the start date',
    path: ['to'],
  })
  .refine((v) => v.to.getTime() - v.from.getTime() <= MAX_CALENDAR_RANGE_MS, {
    message: 'Date range is too large',
    path: ['to'],
  });

export type CreateLeaveRequestInput = z.infer<typeof createLeaveRequestSchema>;
export type ListMyLeaveQuery = z.infer<typeof listMyLeaveQuerySchema>;
export type BalanceQuery = z.infer<typeof balanceQuerySchema>;
export type SetAllowanceInput = z.infer<typeof setAllowanceSchema>;
export type ApprovalQueueQuery = z.infer<typeof approvalQueueQuerySchema>;
export type DecideLeaveRequestInput = z.infer<typeof decideLeaveRequestSchema>;
export type TeamCalendarQuery = z.infer<typeof teamCalendarQuerySchema>;
