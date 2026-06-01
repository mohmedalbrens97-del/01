import { describe, it, expect } from 'vitest';
import { toLeaveRequestDTO } from '../src/lib/leave-dto';

// A row carrying the decision columns (approverId/decisionNote/decidedAt) and
// other internals the DTO must NOT expose in Step 2.
const row = {
  id: 'lr_1',
  employeeId: 'emp_1',
  leaveTypeId: 'lt_1',
  startDate: new Date('2026-06-01T00:00:00.000Z'),
  endDate: new Date('2026-06-05T00:00:00.000Z'),
  workingDays: 5,
  reason: 'Holiday',
  status: 'pending',
  approverId: 'usr_admin',
  decisionNote: 'looks fine',
  decidedAt: new Date('2026-06-02T10:00:00.000Z'),
  createdAt: new Date('2026-05-30T09:00:00.000Z'),
  updatedAt: new Date('2026-05-30T09:00:00.000Z'),
  leaveType: { id: 'lt_1', name: 'Annual', color: '#3b82f6' },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
} as any;

const FORBIDDEN_KEYS = [
  'employeeId',
  'leaveTypeId',
  'approverId',
  'decisionNote',
  'decidedAt',
  'updatedAt',
];

describe('toLeaveRequestDTO', () => {
  it('exposes only the allowlisted fields', () => {
    const dto = toLeaveRequestDTO(row);
    expect(Object.keys(dto).sort()).toEqual(
      [
        'id',
        'leaveType',
        'startDate',
        'endDate',
        'workingDays',
        'reason',
        'status',
        'createdAt',
      ].sort(),
    );
  });

  it('never serializes a decision/internal field (Step 2)', () => {
    const keys = Object.keys(toLeaveRequestDTO(row));
    for (const key of FORBIDDEN_KEYS) {
      expect(keys).not.toContain(key);
    }
  });

  it('formats dates as YYYY-MM-DD and keeps createdAt as an ISO timestamp', () => {
    const dto = toLeaveRequestDTO(row);
    expect(dto.startDate).toBe('2026-06-01');
    expect(dto.endDate).toBe('2026-06-05');
    expect(dto.createdAt).toBe('2026-05-30T09:00:00.000Z');
  });

  it('trims the leaveType down to id/name/color', () => {
    const dto = toLeaveRequestDTO(row);
    expect(dto.leaveType).toEqual({ id: 'lt_1', name: 'Annual', color: '#3b82f6' });
  });
});
