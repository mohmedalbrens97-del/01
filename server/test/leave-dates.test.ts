import { describe, it, expect } from 'vitest';
import { countWorkingDays } from '../src/lib/leave-dates';

// Dates use UTC midnight; weekday is computed in UTC to match the helper.
const d = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe('countWorkingDays', () => {
  it('counts a single weekday as one day', () => {
    // 2026-06-01 is a Monday.
    expect(countWorkingDays(d('2026-06-01'), d('2026-06-01'))).toBe(1);
  });

  it('counts a full Mon–Fri week as five days', () => {
    expect(countWorkingDays(d('2026-06-01'), d('2026-06-05'))).toBe(5);
  });

  it('excludes the weekend inside a range', () => {
    // Mon 2026-06-01 through Sun 2026-06-07 → 5 working days (Sat/Sun dropped).
    expect(countWorkingDays(d('2026-06-01'), d('2026-06-07'))).toBe(5);
  });

  it('returns zero for a weekend-only range', () => {
    // Sat 2026-06-06 to Sun 2026-06-07.
    expect(countWorkingDays(d('2026-06-06'), d('2026-06-07'))).toBe(0);
  });

  it('counts across a multi-week span correctly', () => {
    // Mon 2026-06-01 to Fri 2026-06-12 = two full work weeks = 10.
    expect(countWorkingDays(d('2026-06-01'), d('2026-06-12'))).toBe(10);
  });

  it('throws when the end precedes the start', () => {
    expect(() => countWorkingDays(d('2026-06-05'), d('2026-06-01'))).toThrow(
      RangeError,
    );
  });
});
