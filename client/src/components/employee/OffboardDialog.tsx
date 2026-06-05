import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTerminateEmployee } from '@/hooks/useEmployees';
import {
  terminationTypeField,
  terminationReasonField,
} from '@/lib/validation';
import {
  TerminationType,
  TERMINATION_TYPE_LABELS,
  type TerminateEmployeeInput,
} from '@/types';
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { FormField } from '@/components/form/FormField';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

// Form schema: a category is required; the note is optional. The select starts
// empty ('' is allowed by the input, then rejected by the object-level refine)
// so the admin makes a deliberate choice — mirrors
// server/src/validation/employees.schema.ts.
const offboardSchema = z
  .object({
    terminationType: z.union([terminationTypeField, z.literal('')]),
    reason: terminationReasonField,
  })
  .refine((v) => v.terminationType !== '', {
    message: 'Select a reason',
    path: ['terminationType'],
  });
type OffboardValues = z.infer<typeof offboardSchema>;

const TYPE_OPTIONS = Object.values(TerminationType);

export function OffboardDialog({
  id,
  employeeName,
  directReportsCount = 0,
}: {
  id: string;
  employeeName: string;
  directReportsCount?: number;
}) {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const terminate = useTerminateEmployee(id);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OffboardValues>({
    resolver: zodResolver(offboardSchema),
    defaultValues: { terminationType: '', reason: '' },
  });

  // Reset the form + transient error each time the dialog opens/closes so a
  // re-open never shows stale input.
  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      reset();
      setFormError(null);
    }
  }

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    const body: TerminateEmployeeInput = {
      // Refined above: non-empty at runtime.
      terminationType: values.terminationType as TerminationType,
      reason: values.reason.trim() || undefined,
    };
    terminate.mutate(body, {
      onSuccess: () => onOpenChange(false),
      onError: (err) => {
        setFormError(
          isNetworkError(err)
            ? NETWORK_ERROR_MESSAGE
            : 'Could not offboard this employee. Please try again.',
        );
      },
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">
          Offboard
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Offboard {employeeName}</DialogTitle>
          <DialogDescription>
            Their account is deactivated and they can no longer sign in. Their
            leave history is kept and they can be reactivated later.
          </DialogDescription>
        </DialogHeader>

        {directReportsCount > 0 && (
          <p className="rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-800">
            {employeeName} manages {directReportsCount}{' '}
            {directReportsCount === 1 ? 'report' : 'reports'}. Reassign{' '}
            {directReportsCount === 1 ? 'them' : 'them'} to another manager after
            offboarding.
          </p>
        )}

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormField
            label="Reason"
            htmlFor="terminationType"
            error={errors.terminationType?.message}
          >
            <Select
              id="terminationType"
              aria-invalid={!!errors.terminationType}
              defaultValue=""
              {...register('terminationType')}
            >
              <option value="" disabled>
                Select a reason…
              </option>
              {TYPE_OPTIONS.map((type) => (
                <option key={type} value={type}>
                  {/* type is a TerminationType union value, safe to index. */}
                  {/* eslint-disable-next-line security/detect-object-injection */}
                  {TERMINATION_TYPE_LABELS[type]}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Note (optional)"
            htmlFor="reason"
            error={errors.reason?.message}
          >
            <textarea
              id="reason"
              rows={3}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              aria-invalid={!!errors.reason}
              {...register('reason')}
            />
          </FormField>

          {formError && <p className="form-error">{formError}</p>}

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={terminate.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={terminate.isPending}
            >
              {terminate.isPending ? 'Offboarding…' : 'Offboard'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
