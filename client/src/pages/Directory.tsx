import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  type RowSelectionState,
} from '@tanstack/react-table';
import { useDirectory } from '@/hooks/useDirectory';
import { EmploymentStatus, ROLE_LABELS, type DirectoryEntry } from '@/types';
import { Button } from '@/components/ui/button';
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { TablePager } from '@/components/TablePager';
import { TableRowsSkeleton } from '@/components/skeletons';

const columnHelper = createColumnHelper<DirectoryEntry>();

// Columns are presentation only — the server already searched/filtered/sorted.
const columns = [
  columnHelper.accessor('name', {
    header: 'Name',
    cell: (info) => {
      const row = info.row.original;
      return (
        <div className="flex items-center gap-2">
          {row.photo ? (
            <img
              src={row.photo}
              alt=""
              className="h-7 w-7 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
              {info.getValue().charAt(0).toUpperCase()}
            </span>
          )}
          <Link
            to={`/employees/${row.id}`}
            // Don't let opening a profile also toggle the row's selection.
            onClick={(e) => e.stopPropagation()}
            className="font-medium hover:underline"
          >
            {info.getValue()}
          </Link>
        </div>
      );
    },
  }),
  columnHelper.accessor('role', {
    header: 'Role',
    cell: (info) => ROLE_LABELS[info.getValue()],
  }),
  columnHelper.accessor('jobTitle', {
    header: 'Job title',
    cell: (info) => info.getValue() ?? '—',
  }),
  columnHelper.accessor((row) => row.department?.name ?? null, {
    id: 'department',
    header: 'Department',
    cell: (info) => info.getValue() ?? '—',
  }),
];

export default function Directory() {
  const vm = useDirectory();

  // Multi-row selection: clicking a row toggles it, clicking again clears it.
  // Kept in page state (not the URL) — purely a transient client interaction.
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  // TanStack Table's headless hook returns non-memoizable functions, which the
  // React Compiler lint flags; that's expected and safe here (we don't pass the
  // table instance into other memoized hooks).
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: vm.rows,
    columns,
    state: { rowSelection },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Directory</h1>
          <p className="muted-text">
            {vm.status === EmploymentStatus.Terminated
              ? 'Former employees who have been offboarded.'
              : 'Browse and search employees.'}
          </p>
        </div>

        {/* Active / former toggle — admin-only (the former view is server-gated). */}
        {vm.isAdmin && (
          <div className="flex gap-2">
            <Button
              variant={
                vm.status === EmploymentStatus.Active ? 'default' : 'outline'
              }
              size="sm"
              onClick={() => vm.setStatus(EmploymentStatus.Active)}
            >
              Active
            </Button>
            <Button
              variant={
                vm.status === EmploymentStatus.Terminated ? 'default' : 'outline'
              }
              size="sm"
              onClick={() => vm.setStatus(EmploymentStatus.Terminated)}
            >
              Former
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          placeholder="Search by name or job title…"
          value={vm.search}
          onChange={(e) => vm.setSearch(e.target.value)}
          className="sm:max-w-xs"
          aria-label="Search employees"
        />
        <Select
          value={vm.departmentId}
          onChange={(e) => vm.setDepartmentId(e.target.value)}
          className="sm:max-w-xs"
          aria-label="Filter by department"
        >
          <option value="">All departments</option>
          {vm.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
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
              rows={8}
              columns={[
                { width: 'w-32', avatar: true },
                { width: 'w-16' },
                { width: 'w-24' },
                { width: 'w-20' },
              ]}
            />
          ) : vm.isError ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="py-6 form-error">
                {isNetworkError(vm.error)
                  ? NETWORK_ERROR_MESSAGE
                  : 'Could not load the directory. Please try again.'}
              </TableCell>
            </TableRow>
          ) : table.getRowModel().rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="py-6 muted-text">
                No employees found.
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
        noun="employee"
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
