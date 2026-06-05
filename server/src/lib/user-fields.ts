/**
 * Extra fields stored on the user beyond Better Auth's core columns.
 *
 * Both are `input: false` — server-controlled only. A user can never set them
 * through any Better Auth input path: sign-up is disabled (`disableSignUp`), and
 * the core `/api/auth/update-user` endpoint ignores `input: false` fields. This
 * is what keeps `role` from being self-assigned to escalate privilege now that
 * we no longer use the admin plugin's role handling — only our own code (the
 * create-user route in routes/admin.ts and the seed script) writes `role`,
 * always via Prisma with a `z.enum` check.
 *
 * Kept in its own dependency-free module so the security invariant can be
 * unit-tested without a database or a live auth instance — see
 * test/user-fields.test.ts.
 */
export const userAdditionalFields = {
  // Replaces the admin plugin's role handling. Least-privilege default.
  role: {
    type: 'string',
    required: false,
    defaultValue: 'employee',
    input: false,
  },
  // Force password change on first login / after admin reset.
  mustChangePassword: {
    type: 'boolean',
    required: false,
    defaultValue: false,
    input: false,
  },
  // Auth gate mirrored from Employee.status: false once the employee is
  // offboarded, which blocks sign-in and every authed route. Server-controlled
  // only (input:false) — a user can never re-enable themselves.
  active: {
    type: 'boolean',
    required: false,
    defaultValue: true,
    input: false,
  },
} as const;
