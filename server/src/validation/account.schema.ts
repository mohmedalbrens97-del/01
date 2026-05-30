import { z } from 'zod';

// Password strength policy for new passwords set by the user (force-change /
// later reset). Login deliberately does NOT enforce this — see Login.tsx — so
// the rules live here, on the forms that mint a password. The client mirrors
// this policy for instant feedback (client/src/pages/ChangePassword.tsx); keep
// the two in sync until a shared workspace exists to hold one source of truth.
// Bounds match Better Auth's defaults (minPasswordLength 8 / maxPasswordLength
// 128) so a password that passes here is never rejected by Better Auth.
const newPasswordPolicy = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const changePasswordSchema = z
  .object({
    // No policy on the current password: it must accept whatever the account's
    // existing (possibly admin-issued temp) password is. Cap length to bound
    // the payload.
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: newPasswordPolicy,
  })
  // Block reusing the temp/old password as the "new" one — otherwise a forced
  // change could be satisfied without actually changing anything.
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  });
