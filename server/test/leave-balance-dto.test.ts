import { describe, it, expect } from 'vitest';
import { toLeaveBalanceDTO } from '../src/lib/leave-balance-dto';

// A row carrying internal columns the DTO must not expose.
const row = {
  year: 2026,
  allocated: 20,
  used: 5,
  leaveType: { id: 'lt_1', name: 'Annual', color: '#3b82f6' },
  id: 'lb_1',
  employeeId: 'emp_1',
  leaveTypeId: 'lt_1',
  createdAt: new Date(),
  updatedAt: new Date(),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
} as any;

const FORBIDDEN_KEYS = [
  'id',
  'employeeId',
  'leaveTypeId',
  'createdAt',
  'updatedAt',
];

describe('toLeaveBalanceDTO', () => {
  it('computes available = allocated - used', () => {
    expect(toLeaveBalanceDTO(row).available).toBe(15);
  });

  it('can go to zero but otherwise just subtracts', () => {
    expect(toLeaveBalanceDTO({ ...row, used: 20 }).available).toBe(0);
  });

  it('exposes only the allowlisted fields', () => {
    expect(Object.keys(toLeaveBalanceDTO(row)).sort()).toEqual(
      ['allocated', 'available', 'leaveType', 'used', 'year'].sort(),
    );
  });

  it('never serializes an internal column', () => {
    const keys = Object.keys(toLeaveBalanceDTO(row));
    for (const key of FORBIDDEN_KEYS) {
      expect(keys).not.toContain(key);
    }
  });

  it('trims the leaveType to id/name/color', () => {
    expect(toLeaveBalanceDTO(row).leaveType).toEqual({
      id: 'lt_1',
      name: 'Annual',
      color: '#3b82f6',
    });
  });
});
