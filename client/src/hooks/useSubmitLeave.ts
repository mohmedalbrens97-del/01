import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLeaveTypeList } from '@/hooks/useLeaveTypes';
import { useCreateLeave, useLeaveBalance } from '@/hooks/useLeaves';
import {
  leaveTypeIdField,
  leaveDateField,
  leaveReasonField,
} from '@/lib/validation';
import {
  getErrorCode,
  isNetworkError,
  NETWORK_ERROR_MESSAGE,
} from '@/lib/api-error';
import type { UseFormRegister, FieldErrors } from 'react-hook-form';
import type { LeaveType, LeaveBalance } from '@/types';

// Form values are strings (native inputs). The cross-field rule mirrors the
// server: end cannot precede start. 'YYYY-MM-DD' strings compare correctly.
const submitLeaveSchema = z
  .object({
    leaveTypeId: leaveTypeIdField,
    startDate: leaveDateField,
    endDate: leaveDateField,
    reason: leaveReasonField,
  })
  .refine((v) => v.startDate <= v.endDate, {
    message: 'End date cannot be before the start date',
    path: ['endDate'],
  });

type SubmitLeaveValues = z.infer<typeof submitLeaveSchema>;

const EMPTY_FORM: SubmitLeaveValues = {
  leaveTypeId: '',
  startDate: '',
  endDate: '',
  reason: '',
};

export type SubmitLeaveViewModel =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      leaveTypes: LeaveType[];
      // Own current-year balances, shown as a remaining-days summary. Empty
      // until the balance query resolves (the form is usable regardless).
      balances: LeaveBalance[];
      register: UseFormRegister<SubmitLeaveValues>;
      errors: FieldErrors<SubmitLeaveValues>;
      onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
      isSaving: boolean;
      formError: string | null;
    };

// Controller for the Submit Leave page. Loads the active leave types for the
// select, owns the form, and maps server errors back onto the form.
export function useSubmitLeave(): SubmitLeaveViewModel {
  const navigate = useNavigate();
  const typesQuery = useLeaveTypeList(); // active types only
  const balanceQuery = useLeaveBalance(); // own, current year
  const createMutation = useCreateLeave();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SubmitLeaveValues>({
    resolver: zodResolver(submitLeaveSchema),
    defaultValues: EMPTY_FORM,
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    createMutation.mutate(
      {
        leaveTypeId: values.leaveTypeId,
        startDate: values.startDate,
        endDate: values.endDate,
        reason: values.reason.trim() === '' ? undefined : values.reason.trim(),
      },
      {
        onSuccess: () => navigate('/leave/mine'),
        onError: (err) => {
          if (isNetworkError(err)) {
            setFormError(NETWORK_ERROR_MESSAGE);
            return;
          }
          const code = getErrorCode(err);
          if (code === 'LEAVE_OVERLAP') {
            setFormError(
              'You already have a request that overlaps these dates.',
            );
            return;
          }
          if (code === 'VALIDATION_ERROR') {
            // The only server-side validation the client can't pre-check is the
            // type being inactive/missing.
            setError('leaveTypeId', {
              message: 'Select an active leave type.',
            });
            return;
          }
          setFormError('Could not submit your request. Please try again.');
        },
      },
    );
  });

  if (typesQuery.isPending) return { status: 'loading' };
  if (typesQuery.isError) {
    return {
      status: 'error',
      message: isNetworkError(typesQuery.error)
        ? NETWORK_ERROR_MESSAGE
        : 'Could not load leave types. Please try again.',
    };
  }

  return {
    status: 'ready',
    leaveTypes: typesQuery.data,
    balances: balanceQuery.data?.balances ?? [],
    register,
    errors,
    onSubmit,
    isSaving: createMutation.isPending,
    formError,
  };
}
