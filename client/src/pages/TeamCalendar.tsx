import {
  Calendar,
  dateFnsLocalizer,
  type EventPropGetter,
} from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { useTeamCalendarPage } from '@/hooks/useTeamCalendarPage';
import type { RbcEvent } from '@/lib/calendar';
import { Skeleton } from '@/components/ui/skeleton';
import 'react-big-calendar/lib/css/react-big-calendar.css';

// react-big-calendar needs a date library adapter; we use date-fns (lighter than
// moment and already a transitive-free dep). Built once at module scope.
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales: { 'en-US': enUS },
});

// Tint each absence with its leave type's color (falls back to the default rbc
// blue when a type has no color set).
const eventPropGetter: EventPropGetter<RbcEvent> = (event) => {
  const { color } = event.resource;
  return color ? { style: { backgroundColor: color, borderColor: color } } : {};
};

export default function TeamCalendar() {
  const vm = useTeamCalendarPage();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Team calendar</h1>
        <p className="muted-text">
          Approved absences across the company. Use the controls to change month.
        </p>
      </div>

      {vm.status === 'error' && <p className="form-error">{vm.message}</p>}

      {vm.status === 'loading' ? (
        <Skeleton className="h-[600px] w-full rounded-lg" />
      ) : vm.status === 'ready' ? (
        <div className="rounded-lg border bg-background p-4">
          <Calendar<RbcEvent>
            localizer={localizer}
            events={vm.events}
            date={vm.date}
            onNavigate={vm.onNavigate}
            defaultView="month"
            views={['month']}
            startAccessor="start"
            endAccessor="end"
            eventPropGetter={eventPropGetter}
            popup
            style={{ height: 600 }}
          />
        </div>
      ) : null}
    </div>
  );
}
