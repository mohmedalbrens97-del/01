import { Link } from 'react-router-dom';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { useDirectory } from '@/hooks/useDirectory';
import { ROLE_LABELS, type DirectoryEntry } from '@/types';
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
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

  // TanStack Table's headless hook returns non-memoizable functions, which the
  // React Compiler lint flags; that's expected and safe here (we don't pass the
  // table instance into other memoized hooks).
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: vm.rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Directory</h1>
        <p className="muted-text">Browse and search employees.</p>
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
                rows={8}
                columns={[
                  { width: 'w-32', avatar: true },
                  { width: 'w-16' },
                  { width: 'w-24' },
                  { width: 'w-20' },
                ]}
              />
            ) : vm.isError ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6 form-error">
                  {isNetworkError(vm.error)
                    ? NETWORK_ERROR_MESSAGE
                    : 'Could not load the directory. Please try again.'}
                </td>
              </tr>
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6 muted-text">
                  No employees found.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-b last:border-0">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-2">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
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
          {vm.total} {vm.total === 1 ? 'employee' : 'employees'}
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
