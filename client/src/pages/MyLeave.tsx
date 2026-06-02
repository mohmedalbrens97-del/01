import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  type RowSelectionState,
} from '@tanstack/react-table';
import { useMyLeaveHistory } from '@/hooks/useMyLeaveHistory';
import {
  LeaveStatus,
  LEAVE_STATUS_LABELS,
  type LeaveRequest,
} from '@/types';
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatusBadge } from '@/components/StatusBadge';
import { TablePager } from '@/components/TablePager';
import { TableRowsSkeleton } from '@/components/skeletons';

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
            // Don't let cancelling also toggle the row's selection.
            onClick={(e) => {
              e.stopPropagation();
              meta.cancel(row.original.id);
            }}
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

  // Multi-row selection: click a row to select, click again to clear.
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: vm.rows,
    columns,
    state: { rowSelection },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    getRowId: (row) => row.id,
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

      <Table aria-busy={vm.isPending}>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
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
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="py-6 form-error">
                {isNetworkError(vm.error)
                  ? NETWORK_ERROR_MESSAGE
                  : 'Could not load your leave requests. Please try again.'}
              </TableCell>
            </TableRow>
          ) : table.getRowModel().rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="py-6 muted-text">
                No leave requests yet.
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() ? 'selected' : undefined}
                onClick={() => row.toggleSelected()}
                className="cursor-pointer"
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <TablePager
        total={vm.total}
        noun="request"
        selectedCount={table.getSelectedRowModel().rows.length}
        page={vm.page}
        pageCount={vm.pageCount}
        canPrev={vm.canPrev}
        canNext={vm.canNext}
        onPrev={vm.goPrev}
        onNext={vm.goNext}
      />
    </div>
  );
}
