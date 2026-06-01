import type { TeamCalendarEvent } from '@/types';

// Pure helpers for the team calendar, kept out of the view-model hook so they're
// unit-testable. They bridge the server's ISO date strings (YYYY-MM-DD, endDate
// inclusive) and react-big-calendar's local Date model (all-day end EXCLUSIVE).

// A react-big-calendar event. `start`/`end` are local Dates; for an all-day
// event rbc treats `end` as exclusive, so a one-day absence spans [day, day+1).
// `resource` carries the leave-type color for eventPropGetter.
export interface RbcEvent {
  title: string;
  start: Date;
  end: Date;
  allDay: true;
  resource: { color: string | null };
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

// Format a local Date as YYYY-MM-DD (local parts, not UTC).
function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Parse a YYYY-MM-DD string as a LOCAL midnight Date (not UTC) so the calendar
// places the absence on the intended day regardless of timezone.
function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// First and last calendar day of the month containing `date`, as YYYY-MM-DD —
// the window the calendar requests from the server. Day 0 of the next month is
// the last day of this one.
export function monthRange(date: Date): { from: string; to: string } {
  const from = new Date(date.getFullYear(), date.getMonth(), 1);
  const to = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return { from: toIsoDate(from), to: toIsoDate(to) };
}

// Map server events to react-big-calendar events. The inclusive server end date
// becomes an exclusive rbc end (+1 day), so the absence's last day is shaded.
export function toRbcEvents(events: TeamCalendarEvent[]): RbcEvent[] {
  return events.map((e) => {
    const start = parseIsoDate(e.startDate);
    const end = parseIsoDate(e.endDate);
    end.setDate(end.getDate() + 1);
    return {
      title: `${e.employee.name} · ${e.leaveType.name}`,
      start,
      end,
      allDay: true,
      resource: { color: e.leaveType.color },
    };
  });
}
