import { useEffect, useState } from 'react';
import { useEmployeeList } from '@/hooks/useEmployees';
import { useDepartments } from '@/hooks/useDepartments';
import type { DirectoryEntry } from '@/types';

const PAGE_SIZE = 20;

// Controller for the Directory page. Owns search debounce, filter + pagination
// state and the list query; the page renders the table from `rows`. The TanStack
// Table setup stays in the page because its column `cell` renderers are JSX.
export function useDirectory() {
  // `search` is the live input; `q` is the debounced value sent to the API.
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [page, setPage] = useState(1);

  // Debounce the search box so we don't fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  // Any new search/filter resets to the first page. Adjust during render (the
  // React-sanctioned "store previous value" pattern) rather than in an effect,
  // so the page snaps back in the same render the filter changes. The newline
  // delimiter can't appear in the search box or a department id, so the two
  // fields can't combine into a colliding key.
  const filterKey = `${q}\n${departmentId}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  const departmentsQuery = useDepartments();
  const { data, isPending, isError, error } = useEmployeeList({
    q: q || undefined,
    departmentId: departmentId || undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rows: DirectoryEntry[] = data?.data ?? [];

  return {
    search,
    setSearch,
    departmentId,
    setDepartmentId,
    departments: departmentsQuery.data ?? [],
    rows,
    isPending,
    isError,
    error,
    page,
    pageCount,
    total,
    goPrev: () => setPage((p) => Math.max(1, p - 1)),
    goNext: () => setPage((p) => p + 1),
    canPrev: page > 1 && !isPending,
    canNext: page < pageCount && !isPending,
  };
}
