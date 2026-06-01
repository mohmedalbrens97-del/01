import type { LeaveType } from '@prisma/client';

// Output shape for leave types — an explicit allowlist so timestamps or any
// future internal column never leak to the client by accident. Mirrors the
// client `LeaveType` interface in client/src/types.ts.
export interface LeaveTypeDTO {
  id: string;
  name: string;
  defaultAllocation: number;
  color: string | null;
  isActive: boolean;
}

export function toLeaveTypeDTO(row: LeaveType): LeaveTypeDTO {
  return {
    id: row.id,
    name: row.name,
    defaultAllocation: row.defaultAllocation,
    color: row.color,
    isActive: row.isActive,
  };
}
