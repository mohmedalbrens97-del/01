import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

interface SkeletonColumn {
  // Tailwind width class for the bar, e.g. 'w-32'.
  width: string;
  // Render a leading avatar circle before the bar (the name column).
  avatar?: boolean;
}

interface TableRowsSkeletonProps {
  // Number of placeholder rows.
  rows?: number;
  // One entry per table column, shaping that column's placeholder.
  columns: SkeletonColumn[];
}

// Placeholder rows for a loading table, shaped like real rows. Returns a
// fragment of <tr> meant to drop straight into a <tbody>; the rows are
// decorative (aria-hidden) and the table itself carries aria-busy. Every table
// reuses this by passing a different `columns` array — no edits needed here.
export function TableRowsSkeleton({
  rows = 8,
  columns,
}: TableRowsSkeletonProps) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b last:border-0" aria-hidden="true">
          {columns.map((col, c) => (
            <td key={c} className="px-4 py-2">
              {col.avatar ? (
                <div className="flex items-center gap-2">
                  <Skeleton className="h-7 w-7 rounded-full" />
                  <Skeleton className={cn('h-4', col.width)} />
                </div>
              ) : (
                <Skeleton className={cn('h-4', col.width)} />
              )}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
