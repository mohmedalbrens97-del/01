import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { auth } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';
import { generateTempPassword } from '../lib/password.js';
import { sendWelcomeEmail } from './email.service.js';
import { EmailTakenError } from '../http/errors.js';
import { createUserSchema } from '../validation/users.schema.js';

export type CreateUserInput = z.infer<typeof createUserSchema>;

export interface CreatedUser {
  user: { id: string; email: string; name: string; role: string };
  tempPassword: string;
}

/**
 * Admin-only account creation. Input is already Zod-validated by the controller.
 *
 * Creates the user and its credential account atomically (a user without a
 * credential row could never log in), issues a force-change temp password, and
 * hands it back to the creating admin (email delivery lands in Phase 4).
 */
export async function createUser(input: CreateUserInput): Promise<CreatedUser> {
  const { name, role } = input;
  const email = input.email.toLowerCase();

  const tempPassword = generateTempPassword();
  // Reuse Better Auth's hashing so credential login verifies correctly — same
  // approach as the seed script.
  const ctx = await auth.$context;
  const hash = await ctx.password.hash(tempPassword);

  let user;
  try {
    user = await prisma.$transaction(async (tx) => {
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
      // Every account gets a 1:1 HR profile (Phase 2). HR fields are filled in
      // later — employee edits basic info, Admin sets job fields.
      await tx.employee.create({ data: { userId: created.id } });
      return created;
    });
  } catch (err) {
    // Unique constraint on User.email → the address is already taken.
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      throw new EmailTakenError();
    }
    throw err;
  }

  // Deliver the temp password. Fire-and-forget: the send is best-effort and
  // never throws, and we don't want mail latency on the create-user response.
  void sendWelcomeEmail({ email: user.email, name: user.name, tempPassword });

  // Return the temp password to the creating admin: email delivery isn't wired
  // until Phase 4, so the admin needs it to hand off to the new hire. Safe to
  // return here — the endpoint is admin-only and the account is force-change on
  // first login. Shape the user payload to non-sensitive fields only.
  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    tempPassword,
  };
}
