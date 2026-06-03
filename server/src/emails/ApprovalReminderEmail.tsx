import { Section, Text } from '@react-email/components';
import { BaseLayout } from './BaseLayout.js';

const heading = { fontSize: '16px', color: '#0f172a' };
const body = { fontSize: '14px', color: '#334155', lineHeight: '22px' };
const listBox = {
  margin: '16px 0',
  padding: '12px 16px',
  backgroundColor: '#f8fafc',
  borderRadius: '6px',
};
const item = {
  fontSize: '14px',
  color: '#0f172a',
  margin: '0 0 6px',
  lineHeight: '20px',
};
const meta = { color: '#64748b', fontSize: '12px' };

export interface ApprovalReminderItem {
  requesterName: string;
  leaveTypeName: string;
  dateRange: string;
}

export interface ApprovalReminderEmailProps {
  recipientName: string;
  pendingCount: number;
  items: ApprovalReminderItem[];
}

// Sent on a schedule (cron) to a manager/admin who has leave requests still
// waiting in their approval queue — a nudge to act on them.
export function ApprovalReminderEmail({
  recipientName,
  pendingCount,
  items,
}: ApprovalReminderEmailProps) {
  const plural = pendingCount === 1 ? 'request' : 'requests';
  return (
    <BaseLayout preview={`${pendingCount} leave ${plural} awaiting your decision`}>
      <Text style={heading}>Pending leave approvals</Text>
      <Text style={body}>
        Hi {recipientName}, you have {pendingCount} leave {plural} awaiting your
        decision. Please review them in your approval queue.
      </Text>
      <Section style={listBox}>
        {items.map((it, i) => (
          <Text key={i} style={item}>
            {it.requesterName} — {it.leaveTypeName}
            <br />
            <span style={meta}>{it.dateRange}</span>
          </Text>
        ))}
      </Section>
    </BaseLayout>
  );
}
