import { describe, it, expect } from 'vitest';
import { monthRange, toRbcEvents } from '@/lib/calendar';
import type { TeamCalendarEvent } from '@/types';

describe('monthRange', () => {
  it('returns the first and last day of the month containing the date', () => {
    expect(monthRange(new Date(2026, 5, 15))).toEqual({
      from: '2026-06-01',
      to: '2026-06-30',
    });
  });

  it('handles February in a non-leap year', () => {
    expect(monthRange(new Date(2026, 1, 10))).toEqual({
      from: '2026-02-01',
      to: '2026-02-28',
    });
  });

  it('handles February in a leap year', () => {
    expect(monthRange(new Date(2028, 1, 10))).toEqual({
      from: '2028-02-01',
      to: '2028-02-29',
    });
  });
});

const event: TeamCalendarEvent = {
  id: 'lr_1',
  employee: { id: 'emp_1', name: 'Fox Mulder' },
  leaveType: { id: 'lt_1', name: 'Annual', color: '#3b82f6' },
  startDate: '2026-06-01',
  endDate: '2026-06-05',
  workingDays: 5,
};

describe('toRbcEvents', () => {
  it('builds a "<name> · <type>" title and carries the color in resource', () => {
    const [ev] = toRbcEvents([event]);
    expect(ev.title).toBe('Fox Mulder · Annual');
    expect(ev.resource).toEqual({ color: '#3b82f6' });
    expect(ev.allDay).toBe(true);
  });

  it('parses the start as a local midnight Date', () => {
    const [ev] = toRbcEvents([event]);
    expect(ev.start.getFullYear()).toBe(2026);
    expect(ev.start.getMonth()).toBe(5); // June (0-based)
    expect(ev.start.getDate()).toBe(1);
    expect(ev.start.getHours()).toBe(0);
  });

  it('makes the inclusive end exclusive (last day + 1) so it renders shaded', () => {
    const [ev] = toRbcEvents([event]);
    // endDate 2026-06-05 (inclusive) → rbc end 2026-06-06 (exclusive).
    expect(ev.end.getMonth()).toBe(5);
    expect(ev.end.getDate()).toBe(6);
  });

  it('preserves null color for an untinted type', () => {
    const [ev] = toRbcEvents([{ ...event, leaveType: { ...event.leaveType, color: null } }]);
    expect(ev.resource.color).toBeNull();
  });
});
