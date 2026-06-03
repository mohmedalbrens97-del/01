import { Section, Text } from '@react-email/components';
import { BaseLayout } from './BaseLayout.js';

const heading = { fontSize: '16px', color: '#0f172a' };
const body = { fontSize: '14px', color: '#334155', lineHeight: '22px' };
const detailBox = {
  margin: '16px 0',
  padding: '12px 16px',
  backgroundColor: '#f8fafc',
  borderRadius: '6px',
  fontSize: '14px',
  color: '#0f172a',
};
const label = { color: '#64748b', fontSize: '12px', margin: '4px 0 0' };
const value = { fontSize: '14px', color: '#0f172a', margin: '0 0 4px' };

export interface LeaveSubmittedEmailProps {
  requesterName: string;
  leaveTypeName: string;
  dateRange: string;
  workingDays: number;
}

// Sent when an employee files a leave request: notifies whoever can decide it
// (their manager, or admins) that a request is waiting in their approval queue.
export function LeaveSubmittedEmail({
  requesterName,
  leaveTypeName,
  dateRange,
  workingDays,
}: LeaveSubmittedEmailProps) {
  return (
    <BaseLayout preview={`${requesterName} submitted a leave request`}>
      <Text style={heading}>New leave request awaiting your decision</Text>
      <Text style={body}>
        {requesterName} has submitted a leave request. Review it in your approval
        queue to approve or reject it.
      </Text>
      <Section style={detailBox}>
        <Text style={label}>Employee</Text>
        <Text style={value}>{requesterName}</Text>
        <Text style={label}>Leave type</Text>
        <Text style={value}>{leaveTypeName}</Text>
        <Text style={label}>Dates</Text>
        <Text style={value}>{dateRange}</Text>
        <Text style={label}>Working days</Text>
        <Text style={value}>{workingDays}</Text>
      </Section>
    </BaseLayout>
  );
}
