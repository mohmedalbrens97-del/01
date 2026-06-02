import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  useLeaveTypeList,
  useCreateLeaveType,
  useUpdateLeaveType,
  useDeactivateLeaveType,
} from '@/hooks/useLeaveTypes';
import { getErrorCode } from '@/lib/api-error';
import {
  leaveTypeNameField,
  defaultAllocationField,
  leaveColorField,
} from '@/lib/validation';
import type { LeaveType } from '@/types';

// Form fields are all strings (RHF + native inputs); the hook converts them to
// the API shape on submit. Field fragments live in @/lib/validation and mirror
// server/src/validation/leave-types.schema.ts.
const leaveTypeFormSchema = z.object({
  name: leaveTypeNameField,
  defaultAllocation: defaultAllocationField,
  color: leaveColorField,
});

type LeaveTypeFormValues = z.infer<typeof leaveTypeFormSchema>;

const EMPTY_FORM: LeaveTypeFormValues = {
  name: '',
  defaultAllocation: '0',
  color: '',
};

// Controller for the Leave Types config page. Owns the list (including inactive
// types, for the admin view), a single create/edit form, and the activate/
// deactivate toggle. The page renders the table + form from what's returned.
export function useLeaveTypesConfig() {
  const list = useLeaveTypeList(true);
  const createMutation = useCreateLeaveType();
  const updateMutation = useUpdateLeaveType();
  const deactivateMutation = useDeactivateLeaveType();

  // null = the form is in "create" mode; a string id = editing that type.
  const [editingId, setEditingId] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<LeaveTypeFormValues>({
    resolver: zodResolver(leaveTypeFormSchema),
    defaultValues: EMPTY_FORM,
  });

  const startEdit = (type: LeaveType) => {
    setEditingId(type.id);
    reset({
      name: type.name,
      defaultAllocation: String(type.defaultAllocation),
      color: type.color ?? '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    reset(EMPTY_FORM);
  };

  const onSubmit = handleSubmit((values) => {
    const input = {
      name: values.name,
      defaultAllocation: Number(values.defaultAllocation),
      color: values.color === '' ? null : values.color,
    };

    // Duplicate name comes back as a VALIDATION_ERROR; surface it on the field.
    const onError = (err: unknown) => {
      if (getErrorCode(err) === 'VALIDATION_ERROR') {
        setError('name', {
          message: 'A leave type with that name already exists.',
        });
      }
    };

    if (editingId) {
      updateMutation.mutate(
        { id: editingId, input },
        { onSuccess: cancelEdit, onError },
      );
    } else {
      createMutation.mutate(input, {
        onSuccess: () => reset(EMPTY_FORM),
        onError,
      });
    }
  });

  // Toggle active state: deactivate via the soft-delete endpoint, reactivate
  // via a plain update.
  const toggleActive = (type: LeaveType) => {
    if (type.isActive) {
      deactivateMutation.mutate(type.id);
    } else {
      updateMutation.mutate({ id: type.id, input: { isActive: true } });
    }
  };

  return {
    types: list.data ?? [],
    isPending: list.isPending,
    isError: list.isError,
    error: list.error,
    register,
    control,
    errors,
    editingId,
    isSaving: createMutation.isPending || updateMutation.isPending,
    onSubmit,
    startEdit,
    cancelEdit,
    toggleActive,
  };
}
