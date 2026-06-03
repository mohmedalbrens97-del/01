// Notification-routing for leave events. This is the email-side analogue of
// lib/leave-access.ts (the pure authz gate): it decides *who gets notified*,
// encoding the same authority that canDecideLeaveRequest enforces, so a
// submitted request reaches exactly the people who can act on it.
//
// Not a security boundary — it only chooses recipients — but the routing must
// stay consistent with the approval gate: an employee-with-manager notifies that
// manager; a manager's own request (or an employee with no manager) notifies the
// admins, since only an admin may decide those.

import type { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from './prisma.js';

// Accept the shared client or a transaction client (same surface for our reads).
type Db = Pick<PrismaClient, 'user' | 'employee'>;

/** Every admin's email — the fan-out target when no single manager can decide. */
export async function getAdminEmails(db: Db = defaultPrisma): Promise<string[]> {
  const admins = await db.user.findMany({
    where: { role: 'admin' },
    select: { email: true },
  });
  return admins.map((a) => a.email);
}

export interface SubmitRecipientContext {
  // Role of the employee who filed the request.
  requesterRole: string;
  // The requester's direct manager (employee id), if any.
  managerId: string | null;
}

/**
 * Resolve the email recipients for a newly-submitted request, mirroring
 * canDecideLeaveRequest:
 *  - an employee WITH a manager → that manager's email;
 *  - a manager's own request, or an employee with no manager → all admins.
 * Returns a de-duplicated list (an admin could also be the manager).
 */
export async function resolveSubmitRecipients(
  ctx: SubmitRecipientContext,
  db: Db = defaultPrisma,
): Promise<string[]> {
  if (ctx.requesterRole === 'employee' && ctx.managerId) {
    const manager = await db.employee.findUnique({
      where: { id: ctx.managerId },
      select: { user: { select: { email: true } } },
    });
    // Manager could have been unset between submit and lookup — fall back to admins.
    if (manager?.user.email) return [manager.user.email];
  }
  return getAdminEmails(db);
}
