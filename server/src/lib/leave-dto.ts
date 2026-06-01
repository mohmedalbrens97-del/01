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

// Output shape for the approval queue and decision responses (Step 4). Extends
// the request DTO with the requester's identity (so a manager/admin can see who
// filed it — and the role, since an admin also sees managers' requests) plus the
// decision fields. Still an allowlist: no auth/internal columns leak.
export interface LeaveApprovalDTO extends LeaveRequestDTO {
  employee: { id: string; name: string; role: string };
  decisionNote: string | null;
  decidedAt: string | null;
}

type LeaveApprovalRow = LeaveRequestWithType & {
  decisionNote: string | null;
  decidedAt: Date | null;
  employee: { id: string; user: { name: string; role: string } };
};

export function toLeaveApprovalDTO(row: LeaveApprovalRow): LeaveApprovalDTO {
  return {
    ...toLeaveRequestDTO(row),
    employee: {
      id: row.employee.id,
      name: row.employee.user.name,
      role: row.employee.user.role,
    },
    decisionNote: row.decisionNote,
    decidedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
  };
}

// Output shape for the team calendar (Step 5) — a company-wide list of approved
// absences that is "visible to all roles". This is deliberately the narrowest of
// the three DTOs: the requester's NAME and the leave TYPE only. No `reason` (it
// can be sensitive), no role, no decision/internal columns — the allowlist is
// the privacy boundary for a view everyone can see. Dates are ISO date strings
// (YYYY-MM-DD); `endDate` is inclusive (the absence's last day).
export interface TeamCalendarEventDTO {
  id: string;
  employee: { id: string; name: string };
  leaveType: { id: string; name: string; color: string | null };
  startDate: string;
  endDate: string;
  workingDays: number;
}

type TeamCalendarRow = Pick<
  LeaveRequest,
  'id' | 'startDate' | 'endDate' | 'workingDays'
> & {
  leaveType: Pick<LeaveType, 'id' | 'name' | 'color'>;
  employee: { id: string; user: { name: string } };
};

export function toTeamCalendarEventDTO(
  row: TeamCalendarRow,
): TeamCalendarEventDTO {
  return {
    id: row.id,
    employee: { id: row.employee.id, name: row.employee.user.name },
    leaveType: {
      id: row.leaveType.id,
      name: row.leaveType.name,
      color: row.leaveType.color,
    },
    startDate: toDateString(row.startDate),
    endDate: toDateString(row.endDate),
    workingDays: row.workingDays,
  };
}
