import { describe, it, expect } from 'vitest';
import {
  createLeaveTypeSchema,
  updateLeaveTypeSchema,
  listLeaveTypesQuerySchema,
} from '../src/validation/leave-types.schema';

// Locks the input contract for the admin-only leave-type endpoints: the name is
// required and bounded, the allowance is a whole number within a year, the color
// (if given) is a hex value, and unknown keys are rejected (strict) so a client
// can't smuggle extra columns into the write.
describe('createLeaveTypeSchema', () => {
  it('accepts a minimal valid type and defaults are left to the service', () => {
    const parsed = createLeaveTypeSchema.safeParse({
      name: 'Annual',
      defaultAllocation: 20,
    });
    expect(parsed.success).toBe(true);
  });

  it('coerces a numeric string allowance to a number', () => {
    const parsed = createLeaveTypeSchema.safeParse({
      name: 'Sick',
      defaultAllocation: '10',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.defaultAllocation).toBe(10);
  });

  it('rejects an empty name', () => {
    expect(
      createLeaveTypeSchema.safeParse({ name: '  ', defaultAllocation: 5 })
        .success,
    ).toBe(false);
  });

  it('rejects a negative or oversized allowance', () => {
    expect(
      createLeaveTypeSchema.safeParse({ name: 'A', defaultAllocation: -1 })
        .success,
    ).toBe(false);
    expect(
      createLeaveTypeSchema.safeParse({ name: 'A', defaultAllocation: 366 })
        .success,
    ).toBe(false);
  });

  it('rejects a non-integer allowance', () => {
    expect(
      createLeaveTypeSchema.safeParse({ name: 'A', defaultAllocation: 5.5 })
        .success,
    ).toBe(false);
  });

  it('accepts a valid hex color and null, rejects garbage', () => {
    expect(
      createLeaveTypeSchema.safeParse({
        name: 'A',
        defaultAllocation: 5,
        color: '#3b82f6',
      }).success,
    ).toBe(true);
    expect(
      createLeaveTypeSchema.safeParse({
        name: 'A',
        defaultAllocation: 5,
        color: null,
      }).success,
    ).toBe(true);
    expect(
      createLeaveTypeSchema.safeParse({
        name: 'A',
        defaultAllocation: 5,
        color: 'blue',
      }).success,
    ).toBe(false);
  });

  it('rejects unknown keys (strict)', () => {
    expect(
      createLeaveTypeSchema.safeParse({
        name: 'A',
        defaultAllocation: 5,
        isAdmin: true,
      }).success,
    ).toBe(false);
  });
});

describe('updateLeaveTypeSchema', () => {
  it('accepts an empty patch and a single-field patch', () => {
    expect(updateLeaveTypeSchema.safeParse({}).success).toBe(true);
    expect(updateLeaveTypeSchema.safeParse({ isActive: false }).success).toBe(
      true,
    );
  });

  it('still rejects unknown keys', () => {
    expect(updateLeaveTypeSchema.safeParse({ nope: 1 }).success).toBe(false);
  });
});

describe('listLeaveTypesQuerySchema', () => {
  it('accepts no query and all=true/false', () => {
    expect(listLeaveTypesQuerySchema.safeParse({}).success).toBe(true);
    expect(listLeaveTypesQuerySchema.safeParse({ all: 'true' }).success).toBe(
      true,
    );
    expect(listLeaveTypesQuerySchema.safeParse({ all: 'false' }).success).toBe(
      true,
    );
  });

  it('rejects an arbitrary all value', () => {
    expect(listLeaveTypesQuerySchema.safeParse({ all: 'yes' }).success).toBe(
      false,
    );
  });
});
