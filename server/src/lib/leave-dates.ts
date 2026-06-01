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
