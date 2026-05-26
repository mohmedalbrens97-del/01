import { Router } from 'express';
import { APIError } from 'better-auth/api';
import { z } from 'zod';
import { auth } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/requireAuth.js';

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

const changePasswordSchema = z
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

export const accountRouter = Router();

// POST /api/account/change-password
// Authenticated self-service password change. requireAuth allows this path
// through even while `mustChangePassword` is set (it special-cases any route
// ending in /change-password), which is what makes the forced-change flow
// reachable. Better Auth verifies the current password; on success we lift the
// force-change flag — the two are coupled so the flag can't be cleared without
// a real password change.
accountRouter.post('/change-password', requireAuth, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { currentPassword, newPassword } = parsed.data;
  // requireAuth guarantees req.user; assert for the type-checker.
  const userId = req.user!.id;

  try {
    // Better Auth verifies `currentPassword` and rewrites the credential hash.
    // We intentionally don't pass `revokeOtherSessions`: a forced change runs
    // right after first login / admin reset when this is the only session, and
    // skipping it avoids rotating the current session cookie. Revoking a user's
    // other sessions belongs to the admin-reset flow (a later slice).
    await auth.api.changePassword({
      body: { currentPassword, newPassword },
      headers: req.headers,
    });
  } catch (err) {
    // Input is already Zod-validated, so the only expected API failure here is
    // a wrong current password. Keep the message generic (no enumeration of
    // which field/why beyond "incorrect").
    if (err instanceof APIError) {
      res.status(400).json({
        error: 'INVALID_CURRENT_PASSWORD',
        message: 'Your current password is incorrect.',
      });
      return;
    }
    console.error('[change-password] unexpected error', err);
    res.status(500).json({ error: 'INTERNAL_ERROR' });
    return;
  }

  // `mustChangePassword` is server-controlled (input:false in auth.ts), so this
  // is the only place it gets turned off — and only after a verified change.
  await prisma.user.update({
    where: { id: userId },
    data: { mustChangePassword: false },
  });

  res.status(200).json({ ok: true });
});
