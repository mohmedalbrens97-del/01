import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { auth } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';
import { generateTempPassword } from '../lib/password.js';
import { sendWelcomeEmail } from '../services/email.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';

// HR Admin creates all accounts — there is no self-registration (sign-up is
// disabled in auth.ts). Role is set at creation; the new hire gets a temp
// password and must change it on first login (mustChangePassword).
const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name is too long'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email is too long')
    .pipe(z.email('Enter a valid email address')),
  role: z.enum(['admin', 'manager', 'employee']),
});

export const adminRouter = Router();

// POST /api/admin/users — admin-only account creation.
// Guarded twice: requireAuth (valid session) + requireRole('admin'). RBAC is
// enforced server-side here; a client-side role check is never trusted.
adminRouter.post(
  '/users',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { name, role } = parsed.data;
    const email = parsed.data.email.toLowerCase();

    const tempPassword = generateTempPassword();
    // Reuse Better Auth's hashing so credential login verifies correctly — same
    // approach as the seed script.
    const ctx = await auth.$context;
    const hash = await ctx.password.hash(tempPassword);

    try {
      // Create the user and its credential account atomically: a user without a
      // credential row could never log in.
      const user = await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            email,
            name,
            role,
            emailVerified: false,
            mustChangePassword: true,
          },
        });
        await tx.account.create({
          data: {
            userId: created.id,
            accountId: created.id,
            providerId: 'credential',
            password: hash,
          },
        });
        return created;
      });

      // Deliver the temp password (dev console now; Resend in Phase 4).
      sendWelcomeEmail({ email: user.email, name: user.name, tempPassword });

      // Return the temp password to the creating admin: email delivery isn't
      // wired until Phase 4, so the admin needs it to hand off to the new hire.
      // Safe to return here — the endpoint is admin-only and the account is
      // force-change on first login. Shape the user payload to non-sensitive
      // fields only.
      res.status(201).json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
        tempPassword,
      });
    } catch (err) {
      // Unique constraint on User.email → the address is already taken.
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        res.status(409).json({
          error: 'EMAIL_TAKEN',
          message: 'An account with that email already exists.',
        });
        return;
      }
      console.error('[admin/create-user] unexpected error', err);
      res.status(500).json({ error: 'INTERNAL_ERROR' });
    }
  },
);
