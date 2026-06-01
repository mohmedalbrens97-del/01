import { useSubmitLeave } from '@/hooks/useSubmitLeave';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { FormField } from '@/components/form/FormField';

// Loading placeholder shaped like the submit form (heading + a card of field
// rows + submit button). Local, like EditEmployee's EditFormSkeleton.
function SubmitLeaveSkeleton() {
  return (
    <Card className="max-w-md" role="status" aria-label="Loading">
      <CardContent className="space-y-4 pt-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
        <Skeleton className="h-9 w-32" />
      </CardContent>
    </Card>
  );
}

export default function SubmitLeave() {
  const vm = useSubmitLeave();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Submit leave</h1>
        <p className="muted-text">
          Request time off. Your manager (or an admin) will review it.
        </p>
      </div>

      {vm.status === 'loading' ? (
        <SubmitLeaveSkeleton />
      ) : vm.status === 'error' ? (
        <p className="form-error">{vm.message}</p>
      ) : (
        <Card className="max-w-md">
          <CardContent className="space-y-4 pt-6">
            {vm.leaveTypes.length === 0 ? (
              <p className="muted-text">
                No leave types are available right now. Please contact an
                administrator.
              </p>
            ) : (
              <>
                {vm.balances.length > 0 && (
                  <p className="muted-text text-sm">
                    Remaining this year:{' '}
                    {vm.balances
                      .map((b) => `${b.leaveType.name} ${b.available}`)
                      .join(' · ')}
                  </p>
                )}
                <form onSubmit={vm.onSubmit} className="space-y-4" noValidate>
                  <FormField
                    label="Leave type"
                    htmlFor="leaveTypeId"
                    error={vm.errors.leaveTypeId?.message}
                  >
                    <Select
                      id="leaveTypeId"
                      aria-invalid={!!vm.errors.leaveTypeId}
                      defaultValue=""
                      {...vm.register('leaveTypeId')}
                    >
                      <option value="" disabled>
                        Select a type…
                      </option>
                      {vm.leaveTypes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField
                    label="Start date"
                    htmlFor="startDate"
                    error={vm.errors.startDate?.message}
                  >
                    <Input
                      id="startDate"
                      type="date"
                      aria-invalid={!!vm.errors.startDate}
                      {...vm.register('startDate')}
                    />
                  </FormField>

                  <FormField
                    label="End date"
                    htmlFor="endDate"
                    error={vm.errors.endDate?.message}
                  >
                    <Input
                      id="endDate"
                      type="date"
                      aria-invalid={!!vm.errors.endDate}
                      {...vm.register('endDate')}
                    />
                  </FormField>

                  <FormField
                    label="Reason (optional)"
                    htmlFor="reason"
                    error={vm.errors.reason?.message}
                  >
                    <Input
                      id="reason"
                      autoComplete="off"
                      aria-invalid={!!vm.errors.reason}
                      {...vm.register('reason')}
                    />
                  </FormField>

                  {vm.formError && <p className="form-error">{vm.formError}</p>}

                  <Button type="submit" disabled={vm.isSaving}>
                    {vm.isSaving ? 'Submitting…' : 'Submit request'}
                  </Button>
                </form>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
