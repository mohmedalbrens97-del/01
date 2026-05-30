import type { IncomingHttpHeaders } from 'node:http';
import { APIError } from 'better-auth/api';
import { z } from 'zod';
import { auth } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';
import { InvalidCurrentPasswordError } from '../http/errors.js';
import { changePasswordSchema } from '../validation/account.schema.js';

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/**
 * Authenticated self-service password change. Input is already Zod-validated by
 * the controller; `userId`/`headers` come from the request session.
 *
 * Better Auth verifies the current password and rewrites the credential hash;
 * on success we lift the force-change flag — the two are coupled so the flag
 * can't be cleared without a real password change.
 */
export async function changePassword(
  userId: string,
  headers: IncomingHttpHeaders,
  input: ChangePasswordInput,
): Promise<void> {
  const { currentPassword, newPassword } = input;

  try {
    // We intentionally don't pass `revokeOtherSessions`: a forced change runs
    // right after first login / admin reset when this is the only session, and
    // skipping it avoids rotating the current session cookie. Revoking a user's
    // other sessions belongs to the admin-reset flow (a later slice).
    await auth.api.changePassword({
      body: { currentPassword, newPassword },
      headers,
    });
  } catch (err) {
    // Input is already Zod-validated, so the only expected API failure here is a
    // wrong current password. Keep the message generic (no enumeration).
    if (err instanceof APIError) {
      throw new InvalidCurrentPasswordError();
    }
    throw err;
  }

  // `mustChangePassword` is server-controlled (input:false in user-fields.ts), so
  // this is the only place it gets turned off — and only after a verified change.
  await prisma.user.update({
    where: { id: userId },
    data: { mustChangePassword: false },
  });
}
