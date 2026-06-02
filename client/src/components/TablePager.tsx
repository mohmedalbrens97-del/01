import { Button } from '@/components/ui/button';

interface TablePagerProps {
  // Total matching rows across all pages (not just the current page).
  total: number;
  // Singular noun for the count, e.g. 'employee'; pluralised with a trailing 's'.
  noun: string;
  // Optional trailing word after the noun, e.g. 'pending'.
  suffix?: string;
  // When set (> 0), shows a "· N selected" hint for row-selectable tables.
  selectedCount?: number;
  page: number;
  pageCount: number;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}

// The teal-tinted summary + pagination bar that sits under every list table.
// The counts ("12 employees", "Page 2 of 5") are emphasised in a darker teal so
// the actual numbers stand out from the muted surrounding text.
export function TablePager({
  total,
  noun,
  suffix,
  selectedCount,
  page,
  pageCount,
  canPrev,
  canNext,
  onPrev,
  onNext,
}: TablePagerProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-teal-500/20 bg-teal-500/10 px-4 py-2">
      <span className="text-sm text-muted-foreground">
        <span className="font-semibold text-teal-700">{total}</span>{' '}
        {total === 1 ? noun : `${noun}s`}
        {suffix ? ` ${suffix}` : ''}
        {selectedCount ? (
          <span className="ml-2 text-teal-700">
            · <span className="font-semibold">{selectedCount}</span> selected
          </span>
        ) : null}
      </span>
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" disabled={!canPrev} onClick={onPrev}>
          Previous
        </Button>
        <span className="text-sm text-muted-foreground">
          Page <span className="font-semibold text-teal-700">{page}</span> of{' '}
          <span className="font-semibold text-teal-700">{pageCount}</span>
        </span>
        <Button variant="outline" size="sm" disabled={!canNext} onClick={onNext}>
          Next
        </Button>
      </div>
    </div>
  );
}
