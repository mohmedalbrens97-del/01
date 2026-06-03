// Pure date helpers for leave requests. No DB, no Prisma — unit-tested in
// isolation (server/test/leave-dates.test.ts).

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Normalize to UTC midnight so day-stepping is immune to DST / local-time drift.
// Requests store DATE-only columns, so the time component is irrelevant.
function toUtcMidnight(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Count working days (Mon–Fri) in the inclusive range [start, end].
 * Weekends are excluded; public holidays are out of scope for the MVP.
 *
 * Assumes `start <= end` (the request schema enforces this). Throws on an
 * inverted range so a bug upstream surfaces rather than silently storing 0.
 */
export function countWorkingDays(start: Date, end: Date): number {
  const from = toUtcMidnight(start);
  const to = toUtcMidnight(end);
  if (to < from) {
    throw new RangeError('end date is before start date');
  }

  let count = 0;
  for (let ts = from; ts <= to; ts += MS_PER_DAY) {
    const day = new Date(ts).getUTCDay(); // 0 = Sun, 6 = Sat
    if (day !== 0 && day !== 6) count += 1;
  }
  return count;
}

// Fixed UTC formatter so a DATE-only column renders the same regardless of the
// server's local timezone (e.g. "3 Jun 2026"). Reused by the email templates.
const dayFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** A single date as a short display string, e.g. "3 Jun 2026". */
export function formatLeaveDate(d: Date): string {
  return dayFormatter.format(d);
}

/**
 * Human-readable inclusive range for email/display: "3 Jun 2026" for a single
 * day, "3 Jun 2026 – 7 Jun 2026" otherwise. Pure — no DB, no locale surprises.
 */
export function formatDateRange(start: Date, end: Date): string {
  const from = formatLeaveDate(start);
  const to = formatLeaveDate(end);
  return from === to ? from : `${from} – ${to}`;
}
