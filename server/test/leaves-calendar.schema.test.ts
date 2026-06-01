import { describe, it, expect } from 'vitest';
import { teamCalendarQuerySchema } from '../src/validation/leaves.schema';

// Locks the input contract for GET /api/leaves/calendar: both bounds required,
// the window is ordered (from <= to), the span is capped (so a request can't
// scan the whole table), and unknown keys are rejected (strict).
describe('teamCalendarQuerySchema', () => {
  it('accepts a valid month window', () => {
    const parsed = teamCalendarQuerySchema.safeParse({
      from: '2026-06-01',
      to: '2026-06-30',
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects a reversed window, flagged on `to`', () => {
    const parsed = teamCalendarQuerySchema.safeParse({
      from: '2026-06-30',
      to: '2026-06-01',
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0]?.path).toEqual(['to']);
    }
  });

  it('rejects a window wider than the cap (> 366 days)', () => {
    const parsed = teamCalendarQuerySchema.safeParse({
      from: '2026-01-01',
      to: '2027-06-01',
    });
    expect(parsed.success).toBe(false);
  });

  it('accepts a window exactly at the cap (366 days apart)', () => {
    // 2026 has 365 days, so Jan 1 2026 → Jan 2 2027 is exactly 366 days = the cap.
    const parsed = teamCalendarQuerySchema.safeParse({
      from: '2026-01-01',
      to: '2027-01-02',
    });
    expect(parsed.success).toBe(true);
  });

  it('requires both bounds', () => {
    expect(
      teamCalendarQuerySchema.safeParse({ from: '2026-06-01' }).success,
    ).toBe(false);
    expect(
      teamCalendarQuerySchema.safeParse({ to: '2026-06-30' }).success,
    ).toBe(false);
  });

  it('rejects an unparseable date', () => {
    expect(
      teamCalendarQuerySchema.safeParse({ from: 'not-a-date', to: '2026-06-30' })
        .success,
    ).toBe(false);
  });

  it('rejects unknown keys (strict)', () => {
    expect(
      teamCalendarQuerySchema.safeParse({
        from: '2026-06-01',
        to: '2026-06-30',
        departmentId: 'dep_1',
      }).success,
    ).toBe(false);
  });
});
