import { useState } from 'react';
import { useLeaveBalancePage } from '@/hooks/useLeaveBalancePage';
import type { LeaveBalance } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { TableRowsSkeleton } from '@/components/skeletons';

// Editable allocation field for one row (admin, current year). Holds its own
// draft so the parent needs no per-row keyed state.
function AllocationCell({
  balance,
  saving,
  onSave,
}: {
  balance: LeaveBalance;
  saving: boolean;
  onSave: (allocated: number) => void;
}) {
  const [value, setValue] = useState(String(balance.allocated));
  const changed = value !== String(balance.allocated);

  return (
    <div className="flex items-center gap-2">
      <Input
        type="number"
        min={0}
        max={365}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-8 w-20"
        aria-label={`Allocated days for ${balance.leaveType.name}`}
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={saving || !changed || value === ''}
        onClick={() => onSave(Number(value))}
      >
        {saving ? 'Saving…' : 'Save'}
      </Button>
    </div>
  );
}

export default function LeaveBalance() {
  const vm = useLeaveBalancePage();

  if (vm.status === 'forbidden') {
    return (
      <p className="muted-text">You do not have access to this balance.</p>
    );
  }
  if (vm.status === 'error') return <p className="form-error">{vm.message}</p>;

  const editing = vm.status === 'ready' && vm.canEdit;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {vm.status === 'ready' && vm.isOwn
              ? 'My leave balance'
              : 'Leave balance'}
          </h1>
          <p className="muted-text">
            Days granted, used, and remaining per leave type.
          </p>
        </div>
        {vm.status === 'ready' && (
          <Select
            value={String(vm.year)}
            onChange={(e) => vm.setYear(Number(e.target.value))}
            className="w-28"
            aria-label="Year"
          >
            {vm.years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
        )}
      </div>

      <Table aria-busy={vm.status === 'loading'}>
        <TableHeader>
          <TableRow>
            <TableHead>Type</TableHead>
            <TableHead>Allocated</TableHead>
            <TableHead>Used</TableHead>
            <TableHead>Remaining</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {vm.status === 'loading' ? (
            <TableRowsSkeleton
              rows={3}
              columns={[
                { width: 'w-24' },
                { width: 'w-12' },
                { width: 'w-12' },
                { width: 'w-12' },
              ]}
            />
          ) : vm.balances.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={4} className="muted-text py-6">
                No leave types configured.
              </TableCell>
            </TableRow>
          ) : (
            vm.balances.map((b) => (
              <TableRow key={b.leaveType.id}>
                <TableCell>
                  <span className="flex items-center gap-2">
                    {b.leaveType.color && (
                      <span
                        className="inline-block h-3 w-3 rounded-full border"
                        style={{ backgroundColor: b.leaveType.color }}
                        aria-hidden="true"
                      />
                    )}
                    {b.leaveType.name}
                  </span>
                </TableCell>
                <TableCell>
                  {editing ? (
                    <AllocationCell
                      balance={b}
                      saving={vm.savingTypeId === b.leaveType.id}
                      onSave={(allocated) => vm.save(b.leaveType.id, allocated)}
                    />
                  ) : (
                    b.allocated
                  )}
                </TableCell>
                <TableCell>{b.used}</TableCell>
                <TableCell className="font-medium">{b.available}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        {vm.status === 'ready' && vm.balances.length > 0 && (
          <TableFooter>
            <TableRow className="hover:bg-transparent">
              <TableCell>Total</TableCell>
              <TableCell>
                {vm.balances.reduce((sum, b) => sum + b.allocated, 0)}
              </TableCell>
              <TableCell>
                {vm.balances.reduce((sum, b) => sum + b.used, 0)}
              </TableCell>
              <TableCell>
                {vm.balances.reduce((sum, b) => sum + b.available, 0)}
              </TableCell>
            </TableRow>
          </TableFooter>
        )}
      </Table>

      {vm.status === 'ready' && vm.saveError && (
        <p className="form-error">{vm.saveError}</p>
      )}
    </div>
  );
}
