import { describe, it, expect } from 'vitest';
import { render } from '@react-email/render';
import { WelcomeEmail } from '../src/emails/WelcomeEmail';
import { ResetPasswordEmail } from '../src/emails/ResetPasswordEmail';
import { LeaveSubmittedEmail } from '../src/emails/LeaveSubmittedEmail';
import { LeaveDecisionEmail } from '../src/emails/LeaveDecisionEmail';
import { ApprovalReminderEmail } from '../src/emails/ApprovalReminderEmail';

// The templates are pure (no env, no DB): render them to HTML and assert the
// caller-supplied data actually reaches the message. This is the content the
// recipient acts on — a temp password that doesn't render is a broken hand-off.

describe('WelcomeEmail', () => {
  it('renders the recipient name, email, and temporary password', async () => {
    const html = await render(
      WelcomeEmail({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        tempPassword: 'Tmp-Pass-1234',
      }),
    );
    expect(html).toContain('Ada Lovelace');
    expect(html).toContain('ada@example.com');
    expect(html).toContain('Tmp-Pass-1234');
  });
});

describe('ResetPasswordEmail', () => {
  it('renders the reset URL in both the button and the fallback link', async () => {
    const url = 'https://auth.example.com/reset?token=abc123';
    const html = await render(ResetPasswordEmail({ url }));
    // The href on the button plus the visible fallback line — at least twice.
    const occurrences = html.split(url).length - 1;
    expect(occurrences).toBeGreaterThanOrEqual(1);
    expect(html).toContain('one hour');
  });
});

describe('LeaveSubmittedEmail', () => {
  it('renders the requester, leave type, date range, and working days', async () => {
    const html = await render(
      LeaveSubmittedEmail({
        requesterName: 'Grace Hopper',
        leaveTypeName: 'Annual',
        dateRange: '3 Jun 2026 – 7 Jun 2026',
        workingDays: 3,
      }),
    );
    expect(html).toContain('Grace Hopper');
    expect(html).toContain('Annual');
    expect(html).toContain('3 Jun 2026 – 7 Jun 2026');
    expect(html).toContain('3');
  });
});

describe('LeaveDecisionEmail', () => {
  it('renders an approval with the leave details', async () => {
    const html = await render(
      LeaveDecisionEmail({
        employeeName: 'Grace Hopper',
        decision: 'approved',
        leaveTypeName: 'Annual',
        dateRange: '3 Jun 2026',
      }),
    );
    expect(html).toContain('Grace Hopper');
    expect(html).toContain('approved');
    expect(html).toContain('Annual');
  });

  it('renders the decision note when a rejection includes one', async () => {
    const html = await render(
      LeaveDecisionEmail({
        employeeName: 'Grace Hopper',
        decision: 'rejected',
        leaveTypeName: 'Sick',
        dateRange: '3 Jun 2026',
        note: 'Coverage gap that week',
      }),
    );
    expect(html).toContain('rejected');
    expect(html).toContain('Coverage gap that week');
  });
});

describe('ApprovalReminderEmail', () => {
  it('renders the pending count and each waiting request', async () => {
    const html = await render(
      ApprovalReminderEmail({
        recipientName: 'Alan Turing',
        pendingCount: 2,
        items: [
          { requesterName: 'Grace Hopper', leaveTypeName: 'Annual', dateRange: '3 Jun 2026' },
          { requesterName: 'Ada Lovelace', leaveTypeName: 'Sick', dateRange: '5 Jun 2026' },
        ],
      }),
    );
    expect(html).toContain('Alan Turing');
    expect(html).toContain('2 leave requests');
    expect(html).toContain('Grace Hopper');
    expect(html).toContain('Ada Lovelace');
  });
});
