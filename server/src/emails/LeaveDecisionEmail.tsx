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
// Status tint mirrors the app's StatusBadge: green approved, red rejected.
const approvedTint = { color: '#15803d', fontWeight: 'bold' as const };
const rejectedTint = { color: '#b91c1c', fontWeight: 'bold' as const };

export interface LeaveDecisionEmailProps {
  employeeName: string;
  decision: 'approved' | 'rejected';
  leaveTypeName: string;
  dateRange: string;
  note?: string | null;
}

// Sent to the employee when a manager/admin decides on their request: tells them
// the outcome and the optional decision note.
export function LeaveDecisionEmail({
  employeeName,
  decision,
  leaveTypeName,
  dateRange,
  note,
}: LeaveDecisionEmailProps) {
  const verb = decision === 'approved' ? 'approved' : 'rejected';
  return (
    <BaseLayout preview={`Your leave request was ${verb}`}>
      <Text style={heading}>
        Your leave request was{' '}
        <span style={decision === 'approved' ? approvedTint : rejectedTint}>
          {verb}
        </span>
      </Text>
      <Text style={body}>
        Hi {employeeName}, a decision has been made on your leave request.
      </Text>
      <Section style={detailBox}>
        <Text style={label}>Leave type</Text>
        <Text style={value}>{leaveTypeName}</Text>
        <Text style={label}>Dates</Text>
        <Text style={value}>{dateRange}</Text>
        <Text style={label}>Decision</Text>
        <Text style={value}>
          <span style={decision === 'approved' ? approvedTint : rejectedTint}>
            {verb.charAt(0).toUpperCase() + verb.slice(1)}
          </span>
        </Text>
        {note ? (
          <>
            <Text style={label}>Note</Text>
            <Text style={value}>{note}</Text>
          </>
        ) : null}
      </Section>
    </BaseLayout>
  );
}
