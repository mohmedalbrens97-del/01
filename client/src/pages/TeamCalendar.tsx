import {
  Calendar,
  dateFnsLocalizer,
  type EventPropGetter,
} from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { useTeamCalendarPage } from '@/hooks/useTeamCalendarPage';
import type { RbcEvent } from '@/lib/calendar';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

// Jump-to-date control: day / month / year dropdowns that move the calendar to a
// specific date. Day count follows the chosen month/year, and the day clamps
// down when switching to a shorter month (e.g. Jan 31 → Feb).
function DateNavigator({
  date,
  onChange,
}: {
  date: Date;
  onChange: (date: Date) => void;
}) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // A ±5-year window around the current year — wide enough to browse history or
  // plan ahead without an unwieldy list.
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 11 }, (_, i) => thisYear - 5 + i);

  const go = (y: number, m: number, d: number) => {
    const maxDay = new Date(y, m + 1, 0).getDate();
    onChange(new Date(y, m, Math.min(d, maxDay)));
  };

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="space-y-1">
        <label htmlFor="cal-day" className="muted-text">
          Day
        </label>
        <Select
          id="cal-day"
          aria-label="Day"
          className="w-20"
          value={day}
          onChange={(e) => go(year, month, Number(e.target.value))}
        >
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-1">
        <label htmlFor="cal-month" className="muted-text">
          Month
        </label>
        <Select
          id="cal-month"
          aria-label="Month"
          className="w-36"
          value={month}
          onChange={(e) => go(year, Number(e.target.value), day)}
        >
          {MONTHS.map((name, i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-1">
        <label htmlFor="cal-year" className="muted-text">
          Year
        </label>
        <Select
          id="cal-year"
          aria-label="Year"
          className="w-28"
          value={year}
          onChange={(e) => go(Number(e.target.value), month, day)}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}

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
          Approved absences across the company. Jump to a date below or use the
          calendar controls.
        </p>
      </div>

      {/* Live in every state so navigation works while loading or after an error. */}
      <DateNavigator date={vm.date} onChange={vm.onNavigate} />

      {vm.status === 'error' && <p className="form-error">{vm.message}</p>}

      {vm.status === 'loading' ? (
        <Skeleton className="h-[600px] w-full rounded-lg" />
      ) : vm.status === 'ready' ? (
        <div className="hr-calendar rounded-lg border border-teal-500/20 bg-teal-500/5 p-4">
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
