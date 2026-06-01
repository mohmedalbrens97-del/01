import { useMemo, useState } from 'react';
import { useTeamCalendar } from '@/hooks/useLeaves';
import { monthRange, toRbcEvents, type RbcEvent } from '@/lib/calendar';
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';

// `date` + `onNavigate` are shared across every state so the page can keep the
// month controls live regardless of load/error; `status` drives the body.
export type TeamCalendarViewModel = {
  date: Date;
  onNavigate: (date: Date) => void;
} & (
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: RbcEvent[] }
);

// Controller for the Team Calendar page. Holds the visible month, derives the
// [from, to] window from it, fetches the company-wide approved absences, and
// maps them to react-big-calendar events. keepPreviousData (in the query hook)
// keeps the prior month on screen while navigating, so only the first load is a
// skeleton.
export function useTeamCalendarPage(): TeamCalendarViewModel {
  const [date, setDate] = useState(() => new Date());
  const { from, to } = useMemo(() => monthRange(date), [date]);

  const query = useTeamCalendar(from, to);
  const events = useMemo(
    () => (query.data ? toRbcEvents(query.data.events) : []),
    [query.data],
  );

  const shared = { date, onNavigate: setDate };

  if (query.isPending) return { ...shared, status: 'loading' };
  if (query.isError) {
    return {
      ...shared,
      status: 'error',
      message: isNetworkError(query.error)
        ? NETWORK_ERROR_MESSAGE
        : 'Could not load the team calendar. Please try again.',
    };
  }

  return { ...shared, status: 'ready', events };
}
