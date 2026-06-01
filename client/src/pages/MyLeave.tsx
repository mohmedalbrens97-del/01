import { Link } from 'react-router-dom';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { useMyLeaveHistory } from '@/hooks/useMyLeaveHistory';
import {
  LeaveStatus,
  LEAVE_STATUS_LABELS,
  type LeaveRequest,
} from '@/types';
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { TableRowsSkeleton } from '@/components/skeletons';

// Colored pill for a request's status. Driven by the LeaveStatus union so a new
// status forces a style here.
const STATUS_STYLES: Record<LeaveStatus, string> = {
  [LeaveStatus.Pending]: 'bg-amber-100 text-amber-800',
  [LeaveStatus.Approved]: 'bg-green-100 text-green-800',
  [LeaveStatus.Rejected]: 'bg-red-100 text-red-800',
};

function StatusBadge({ status }: { status: LeaveStatus }) {
  // `status` is a LeaveStatus union value, not external input — safe to index.
  /* eslint-disable security/detect-object-injection */
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2 py-0.5 text-xs font-medium',
        STATUS_STYLES[status],
      )}
    >
      {LEAVE_STATUS_LABELS[status]}
    </span>
  );
  /* eslint-enable security/detect-object-injection */
}

// Handlers passed to the action column via TanStack Table's `meta`, so columns
// can stay at module scope (cells stay pure of closures over render state).
interface LeaveTableMeta {
  cancel: (id: string) => void;
  cancellingId: string | null;
}

const columnHelper = createColumnHelper<LeaveRequest>();

const columns = [
  columnHelper.accessor((row) => row.leaveType.name, {
    id: 'type',
    header: 'Type',
    cell: (info) => {
      const { color } = info.row.original.leaveType;
      return (
        <span className="flex items-center gap-2">
          {color && (
            <span
              className="inline-block h-3 w-3 rounded-full border"
              style={{ backgroundColor: color }}
              aria-hidden="true"
            />
          )}
          {info.getValue()}
        </span>
      );
    },
  }),
  columnHelper.accessor('startDate', {
    header: 'Dates',
    cell: (info) => `${info.getValue()} → ${info.row.original.endDate}`,
  }),
  columnHelper.accessor('workingDays', {
    header: 'Working days',
    cell: (info) => info.getValue(),
  }),
  columnHelper.accessor('status', {
    header: 'Status',
    cell: (info) => <StatusBadge status={info.getValue()} />,
  }),
  columnHelper.display({
    id: 'actions',
    header: '',
    cell: ({ row, table }) => {
      const meta = table.options.meta as LeaveTableMeta;
      if (row.original.status !== LeaveStatus.Pending) return null;
      return (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={meta.cancellingId === row.original.id}
            onClick={() => meta.cancel(row.original.id)}
          >
            {meta.cancellingId === row.original.id ? 'Cancelling…' : 'Cancel'}
          </Button>
        </div>
      );
    },
  }),
];

export default function MyLeave() {
  const vm = useMyLeaveHistory();

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: vm.rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    meta: { cancel: vm.cancel, cancellingId: vm.cancellingId } satisfies LeaveTableMeta,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">My leave</h1>
          <p className="muted-text">Your leave requests and their status.</p>
        </div>
        <Link to="/leave/submit">
          <Button>Submit leave</Button>
        </Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Select
          value={vm.status}
          onChange={(e) => vm.setStatus(e.target.value as typeof vm.status)}
          className="sm:max-w-xs"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {Object.values(LeaveStatus).map((s) => (
            <option key={s} value={s}>
              {/* s is a LeaveStatus union value, not external input — safe index. */}
              {/* eslint-disable-next-line security/detect-object-injection */}
              {LEAVE_STATUS_LABELS[s]}
            </option>
          ))}
        </Select>
      </div>

      <div className="overflow-hidden rounded-lg border bg-background">
        <table className="w-full text-sm" aria-busy={vm.isPending}>
          <thead className="border-b bg-muted/40 text-left">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="px-4 py-2 font-medium">
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {vm.isPending ? (
              <TableRowsSkeleton
                rows={6}
                columns={[
                  { width: 'w-24' },
                  { width: 'w-32' },
                  { width: 'w-12' },
                  { width: 'w-16' },
                  { width: 'w-20' },
                ]}
              />
            ) : vm.isError ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6 form-error">
                  {isNetworkError(vm.error)
                    ? NETWORK_ERROR_MESSAGE
                    : 'Could not load your leave requests. Please try again.'}
                </td>
              </tr>
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6 muted-text">
                  No leave requests yet.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-b last:border-0">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-2">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <span className="muted-text">
          {vm.total} {vm.total === 1 ? 'request' : 'requests'}
        </span>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={!vm.canPrev}
            onClick={vm.goPrev}
          >
            Previous
          </Button>
          <span className="muted-text">
            Page {vm.page} of {vm.pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!vm.canNext}
            onClick={vm.goNext}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
