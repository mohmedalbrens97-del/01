import type { LeaveBalance, LeaveType } from '@prisma/client';

// Output shape for a leave balance — an explicit allowlist (no id/timestamps/
// foreign keys). `available` is derived here, not stored. Mirrors the client
// `LeaveBalance` interface in client/src/types.ts.
export interface LeaveBalanceDTO {
  leaveType: { id: string; name: string; color: string | null };
  year: number;
  allocated: number;
  used: number;
  available: number;
}

type LeaveBalanceWithType = Pick<LeaveBalance, 'year' | 'allocated' | 'used'> & {
  leaveType: Pick<LeaveType, 'id' | 'name' | 'color'>;
};

export function toLeaveBalanceDTO(row: LeaveBalanceWithType): LeaveBalanceDTO {
  return {
    leaveType: {
      id: row.leaveType.id,
      name: row.leaveType.name,
      color: row.leaveType.color,
    },
    year: row.year,
    allocated: row.allocated,
    used: row.used,
    available: row.allocated - row.used,
  };
}
