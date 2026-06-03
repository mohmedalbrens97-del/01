// Scheduled "pending approvals" nudge. A cron job (registered in server.ts)
// calls sendPendingApprovalReminders once a day; it finds requests that have sat
// pending past a threshold and emails each approver a digest of what's waiting in
// their queue. The grouping mirrors the approval-queue scoping each recipient
// sees (lib/leave-access.ts / listApprovalQueue): a manager is reminded only of
// their direct reports' requests; admins are reminded of the requests only an
// admin can action (managers' own requests + employees with no manager).
//
// The scheduling lives in server.ts (not app.ts) so importing the app for tests
// never spawns a timer; this module is the pure, unit-testable core.

import type { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { formatDateRange } from '../lib/leave-dates.js';
import { sendApprovalReminderEmail } from './email.service.js';
import type { ApprovalReminderItem } from '../emails/ApprovalReminderEmail.js';

type Db = Pick<PrismaClient, 'leaveRequest' | 'user'>;

export interface ReminderSummary {
  // Number of pending-past-threshold requests considered.
  requests: number;
  // Number of distinct recipients emailed.
  recipients: number;
}

interface Digest {
  name: string;
  items: ApprovalReminderItem[];
}

/**
 * Email every approver a digest of the requests still pending in their queue.
 * `now` is injectable for tests; the threshold is REMINDER_AFTER_HOURS before it.
 * Best-effort throughout: each send swallows its own failures, so one bad
 * address never blocks the rest.
 */
export async function sendPendingApprovalReminders(
  db: Db = defaultPrisma,
  now: Date = new Date(),
): Promise<ReminderSummary> {
  const threshold = new Date(now.getTime() - env.REMINDER_AFTER_HOURS * 3_600_000);

  const pending = await db.leaveRequest.findMany({
    where: { status: 'pending', createdAt: { lte: threshold } },
    select: {
      startDate: true,
      endDate: true,
      employee: {
        select: {
          managerId: true,
          user: { select: { name: true, role: true } },
          manager: { select: { user: { select: { name: true, email: true } } } },
        },
      },
      leaveType: { select: { name: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  // One digest per recipient email (deduped — an admin who also manages people
  // gets a single email covering both buckets).
  const digests = new Map<string, Digest>();
  const addItem = (email: string, name: string, item: ApprovalReminderItem) => {
    const d = digests.get(email) ?? { name, items: [] };
    d.items.push(item);
    digests.set(email, d);
  };

  // Requests only an admin can action, accumulated then fanned out to all admins.
  const adminItems: ApprovalReminderItem[] = [];

  for (const req of pending) {
    const item: ApprovalReminderItem = {
      requesterName: req.employee.user.name,
      leaveTypeName: req.leaveType.name,
      dateRange: formatDateRange(req.startDate, req.endDate),
    };

    // An employee with a manager → that manager; everything else (a manager's
    // own request, or an employee with no manager) → the admins. Narrow through
    // locals so the manager/email are known-defined inside the branch.
    const manager = req.employee.manager;
    const managerEmail = manager?.user.email;
    if (
      req.employee.user.role === 'employee' &&
      req.employee.managerId != null &&
      manager &&
      managerEmail
    ) {
      addItem(managerEmail, manager.user.name, item);
    } else {
      adminItems.push(item);
    }
  }

  if (adminItems.length > 0) {
    const admins = await db.user.findMany({
      where: { role: 'admin' },
      select: { name: true, email: true },
    });
    for (const admin of admins) {
      for (const item of adminItems) addItem(admin.email, admin.name, item);
    }
  }

  await Promise.all(
    [...digests.entries()].map(([email, d]) =>
      sendApprovalReminderEmail({
        to: email,
        recipientName: d.name,
        pendingCount: d.items.length,
        items: d.items,
      }),
    ),
  );

  return { requests: pending.length, recipients: digests.size };
}
