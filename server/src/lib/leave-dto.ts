import type { LeaveRequest, LeaveType, LeaveStatus } from '@prisma/client';

// Output shape for a leave request — an explicit allowlist so internal columns
// (and, in Step 2, the not-yet-used decision fields: approverId/decisionNote/
// decidedAt) never leak to the client by accident. Mirrors the client
// `LeaveRequest` interface in client/src/types.ts. Dates are serialized as ISO
// date strings (YYYY-MM-DD) since the columns are DATE-only.
export interface LeaveRequestDTO {
  id: string;
  leaveType: { id: string; name: string; color: string | null };
  startDate: string;
  endDate: string;
  workingDays: number;
  reason: string | null;
  status: LeaveStatus;
  createdAt: string;
}

// Structural input: exactly the columns the service selects (a subset of the
// full row), plus the trimmed leaveType. Avoids requiring the unread decision
// columns so the select stays lean.
type LeaveRequestWithType = Pick<
  LeaveRequest,
  | 'id'
  | 'startDate'
  | 'endDate'
  | 'workingDays'
  | 'reason'
  | 'status'
  | 'createdAt'
> & {
  leaveType: Pick<LeaveType, 'id' | 'name' | 'color'>;
};

function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function toLeaveRequestDTO(row: LeaveRequestWithType): LeaveRequestDTO {
  return {
    id: row.id,
    leaveType: {
      id: row.leaveType.id,
      name: row.leaveType.name,
      color: row.leaveType.color,
    },
    startDate: toDateString(row.startDate),
    endDate: toDateString(row.endDate),
    workingDays: row.workingDays,
    reason: row.reason,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}
