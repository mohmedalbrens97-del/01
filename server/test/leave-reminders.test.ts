import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the two module-load dependencies so importing the service never validates
// the real env or pulls in the email renderer. vi.hoisted gives the email spy a
// stable identity the hoisted vi.mock factory can close over.
const { sendReminder } = vi.hoisted(() => ({ sendReminder: vi.fn() }));

vi.mock('../src/config/env', () => ({ env: { REMINDER_AFTER_HOURS: 24 } }));
vi.mock('../src/services/email.service', () => ({
  sendApprovalReminderEmail: sendReminder,
}));

import { sendPendingApprovalReminders } from '../src/services/leave-reminders.service';

type Db = NonNullable<Parameters<typeof sendPendingApprovalReminders>[0]>;

// One pending row shaped like the service's select.
function row(opts: {
  name: string;
  role: 'employee' | 'manager' | 'admin';
  managerId: string | null;
  manager?: { name: string; email: string } | null;
  leaveType?: string;
}) {
  return {
    startDate: new Date('2026-06-03'),
    endDate: new Date('2026-06-05'),
    employee: {
      managerId: opts.managerId,
      user: { name: opts.name, role: opts.role },
      manager: opts.manager ? { user: opts.manager } : null,
    },
    leaveType: { name: opts.leaveType ?? 'Annual' },
  };
}

function fakeDb(pending: unknown[], admins: { name: string; email: string }[]): Db {
  return {
    leaveRequest: { findMany: vi.fn().mockResolvedValue(pending) },
    user: { findMany: vi.fn().mockResolvedValue(admins) },
  } as unknown as Db;
}

beforeEach(() => sendReminder.mockReset().mockResolvedValue(undefined));

describe('sendPendingApprovalReminders', () => {
  it('reminds a manager of their reports and admins of the rest', async () => {
    const pending = [
      // Employee with a manager → routed to the manager.
      row({
        name: 'Grace',
        role: 'employee',
        managerId: 'm1',
        manager: { name: 'Mgr', email: 'mgr@example.com' },
      }),
      // A manager's own request → admins only.
      row({ name: 'Mgr', role: 'manager', managerId: null }),
      // Employee with no manager → admins only.
      row({ name: 'Orphan', role: 'employee', managerId: null }),
    ];
    const db = fakeDb(pending, [{ name: 'Admin', email: 'admin@example.com' }]);

    const summary = await sendPendingApprovalReminders(db, new Date('2026-06-10T09:00:00Z'));

    expect(summary).toEqual({ requests: 3, recipients: 2 });

    const byRecipient = Object.fromEntries(
      sendReminder.mock.calls.map((c) => [c[0].to, c[0]]),
    );
    // Manager: only their report (Grace), 1 item.
    expect(byRecipient['mgr@example.com'].pendingCount).toBe(1);
    expect(byRecipient['mgr@example.com'].items[0].requesterName).toBe('Grace');
    // Admin: the manager-own + orphan-employee requests, 2 items.
    expect(byRecipient['admin@example.com'].pendingCount).toBe(2);
    expect(
      byRecipient['admin@example.com'].items.map(
        (i: { requesterName: string }) => i.requesterName,
      ),
    ).toEqual(['Mgr', 'Orphan']);
  });

  it('does not query admins when every request routes to a manager', async () => {
    const pending = [
      row({
        name: 'Grace',
        role: 'employee',
        managerId: 'm1',
        manager: { name: 'Mgr', email: 'mgr@example.com' },
      }),
    ];
    const db = fakeDb(pending, []);

    const summary = await sendPendingApprovalReminders(db, new Date('2026-06-10T09:00:00Z'));

    expect(summary).toEqual({ requests: 1, recipients: 1 });
    expect(db.user.findMany).not.toHaveBeenCalled();
    expect(sendReminder).toHaveBeenCalledTimes(1);
  });

  it('queries only requests pending past the threshold, and sends nothing when empty', async () => {
    const db = fakeDb([], []);
    const now = new Date('2026-06-10T09:00:00Z');

    const summary = await sendPendingApprovalReminders(db, now);

    expect(summary).toEqual({ requests: 0, recipients: 0 });
    expect(sendReminder).not.toHaveBeenCalled();
    // 24h before `now`.
    const where = (db.leaveRequest.findMany as ReturnType<typeof vi.fn>).mock
      .calls[0][0].where;
    expect(where.status).toBe('pending');
    expect(where.createdAt.lte).toEqual(new Date('2026-06-09T09:00:00Z'));
  });
});
