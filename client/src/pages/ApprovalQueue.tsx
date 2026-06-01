import { Fragment } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { useApprovals } from '@/hooks/useApprovals';
import { ROLE_LABELS, type LeaveApproval } from '@/types';
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { TableRowsSkeleton } from '@/components/skeletons';

// Handlers/state passed to the action column via TanStack Table's `meta`, so
// columns stay at module scope (cells stay pure of closures over render state).
// The reject panel itself is rendered as an expanded row from the page body,
// where `vm` is directly in scope — meta only needs what the buttons read.
interface ApprovalTableMeta {
  approve: (id: string) => void;
  openReject: (id: string) => void;
  decidingId: string | null;
  rejectingId: string | null;
}

const columnHelper = createColumnHelper<LeaveApproval>();

const columns = [
  columnHelper.accessor((row) => row.employee.name, {
    id: 'requester',
    header: 'Requester',
    cell: (info) => (
      <div className="flex flex-col">
        <span>{info.getValue()}</span>
        <span className="muted-text text-xs">
          {ROLE_LABELS[info.row.original.employee.role]}
        </span>
      </div>
    ),
  }),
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
  columnHelper.accessor('reason', {
    header: 'Reason',
    cell: (info) =>
      info.getValue() ?? <span className="muted-text">—</span>,
  }),
  columnHelper.display({
    id: 'actions',
    header: '',
    cell: ({ row, table }) => {
      const meta = table.options.meta as ApprovalTableMeta;
      const id = row.original.id;
      const isDeciding = meta.decidingId === id;
      // Hide the row's buttons while its reject panel is open — the panel owns
      // the confirm/cancel from there.
      if (meta.rejectingId === id) return null;
      return (
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            size="sm"
            disabled={isDeciding}
            onClick={() => meta.approve(id)}
          >
            {isDeciding ? 'Working…' : 'Approve'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isDeciding}
            onClick={() => meta.openReject(id)}
          >
            Reject
          </Button>
        </div>
      );
    },
  }),
];

export default function ApprovalQueue() {
  const vm = useApprovals();

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: vm.rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    meta: {
      approve: vm.approve,
      openReject: vm.openReject,
      decidingId: vm.decidingId,
      rejectingId: vm.rejectingId,
    } satisfies ApprovalTableMeta,
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Approval queue
        </h1>
        <p className="muted-text">
          Pending requests awaiting your decision, longest-waiting first.
        </p>
      </div>

      {vm.decideError && (
        <p className="form-error">
          {isNetworkError(vm.decideError)
            ? NETWORK_ERROR_MESSAGE
            : 'Could not record that decision. The request may have already been decided — the queue has been refreshed.'}
        </p>
      )}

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
                  { width: 'w-28' },
                  { width: 'w-24' },
                  { width: 'w-32' },
                  { width: 'w-12' },
                  { width: 'w-32' },
                  { width: 'w-28' },
                ]}
              />
            ) : vm.isError ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6 form-error">
                  {isNetworkError(vm.error)
                    ? NETWORK_ERROR_MESSAGE
                    : 'Could not load the approval queue. Please try again.'}
                </td>
              </tr>
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6 muted-text">
                  Nothing awaiting approval.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => {
                const rejecting = vm.rejectingId === row.original.id;
                const busy = vm.decidingId === row.original.id;
                return (
                  <Fragment key={row.id}>
                    <tr className={rejecting ? '' : 'border-b last:border-0'}>
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-2">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </td>
                      ))}
                    </tr>
                    {rejecting && (
                      // Reject panel as its own row beneath the request, so the
                      // requester/type/dates stay visible while typing the reason.
                      <tr className="border-b last:border-0 bg-muted/20">
                        <td colSpan={columns.length} className="px-4 pb-4 pt-1">
                          <div className="space-y-2">
                            <label
                              htmlFor="reject-reason"
                              className="text-sm font-medium"
                            >
                              Reason for rejecting{' '}
                              <span className="muted-text font-normal">
                                ({row.original.employee.name})
                              </span>
                            </label>
                            <textarea
                              id="reject-reason"
                              rows={3}
                              autoFocus
                              value={vm.rejectNote}
                              onChange={(e) => vm.setRejectNote(e.target.value)}
                              aria-invalid={!!vm.rejectError}
                              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
                              placeholder="Let the requester know why this was rejected."
                            />
                            {vm.rejectError && (
                              <p className="form-error">{vm.rejectError}</p>
                            )}
                            <div className="flex justify-end gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={busy}
                                onClick={vm.cancelReject}
                              >
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                disabled={busy}
                                onClick={vm.confirmReject}
                              >
                                {busy ? 'Rejecting…' : 'Confirm rejection'}
                              </Button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <span className="muted-text">
          {vm.total} {vm.total === 1 ? 'request' : 'requests'} pending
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
