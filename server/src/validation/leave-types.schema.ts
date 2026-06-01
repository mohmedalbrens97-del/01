import { z } from 'zod';

// Leave Management (Phase 3) — Admin-managed leave types. Mirrors the client
// form schema in client/src/hooks/useLeaveTypesConfig.ts.

// Optional hex color (#rgb or #rrggbb) used to tint team-calendar events.
const hexColor = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Enter a valid hex color');

export const createLeaveTypeSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Name is required')
      .max(50, 'Name is too long'),
    // Default annual allowance. Coerced so a JSON number or numeric string both
    // work; bounded to a sensible year's worth of days.
    defaultAllocation: z.coerce
      .number()
      .int('Use whole days')
      .min(0, 'Cannot be negative')
      .max(365, 'Too large'),
    // null clears the color; omitted leaves it unset on create.
    color: hexColor.nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

// PATCH: every field optional; unknown keys rejected.
export const updateLeaveTypeSchema = createLeaveTypeSchema.partial().strict();

// GET query. `all=true` asks for inactive types too; the controller only
// honors it for admins.
export const listLeaveTypesQuerySchema = z.object({
  all: z.enum(['true', 'false']).optional(),
});

export type CreateLeaveTypeInput = z.infer<typeof createLeaveTypeSchema>;
export type UpdateLeaveTypeInput = z.infer<typeof updateLeaveTypeSchema>;
export type ListLeaveTypesQuery = z.infer<typeof listLeaveTypesQuerySchema>;
