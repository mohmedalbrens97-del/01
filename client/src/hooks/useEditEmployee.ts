import { useState } from 'react';
import { useForm, type UseFormRegister, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useParams } from 'react-router-dom';
import { useEmployee, useUpdateEmployee, useEmployeeList } from '@/hooks/useEmployees';
import { useDepartments } from '@/hooks/useDepartments';
import {
  emailField,
  nameField,
  phoneField,
  photoUrlField,
  jobTitleField,
  hireDateField,
  contractTypeField,
} from '@/lib/validation';
import { type EmployeeProfile, type UpdateEmployeeInput } from '@/types';
import { getErrorStatus, isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';

// One permissive schema covering every editable field. Non-rendered fields keep
// their (valid) loaded defaults; on submit we send only the fields the viewer is
// allowed to edit. The server remains the authority (it re-checks rights + shape).
const editSchema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneField,
  image: photoUrlField,
  jobTitle: jobTitleField,
  hireDate: hireDateField,
  contractType: z.union([contractTypeField, z.literal('')]),
  departmentId: z.string(),
  managerId: z.string(),
});
type EditValues = z.infer<typeof editSchema>;

// '' from a cleared field means "unset" → null for nullable columns.
const emptyToNull = (v: string) => (v.trim() === '' ? null : v.trim());

const toFormValues = (profile?: EmployeeProfile): EditValues => ({
  name: profile?.name ?? '',
  email: profile?.email ?? '',
  phone: profile?.phone ?? '',
  image: profile?.photo ?? '',
  jobTitle: profile?.jobTitle ?? '',
  hireDate: profile?.hireDate ?? '',
  contractType: profile?.contractType ?? '',
  departmentId: profile?.department?.id ?? '',
  managerId: profile?.manager?.id ?? '',
});

type EditEmployeeViewModel =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error'; message: string }
  | { status: 'denied'; cancelHref: string }
  | {
      status: 'ready';
      profileName: string;
      cancelHref: string;
      can: (field: string) => boolean;
      register: UseFormRegister<EditValues>;
      errors: FieldErrors<EditValues>;
      onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
      isSaving: boolean;
      formError: string | null;
      departmentOptions: { id: string; name: string }[];
      managerOptions: { id: string; name: string }[];
    };

// Controller for the Edit Profile page. Owns data loading, permission gating,
// form state, submit field-mapping and error handling; the page renders the
// view-model it returns. Sub-hooks are called unconditionally (rules of hooks);
// the form is fed the loaded profile via React Hook Form's `values` so it stays
// in sync once `useEmployee` resolves.
export function useEditEmployee(): EditEmployeeViewModel {
  const { id = 'me' } = useParams();
  const navigate = useNavigate();
  const profileQuery = useEmployee(id);
  const departmentsQuery = useDepartments();
  const managersQuery = useEmployeeList({ pageSize: 100 });
  const updateMutation = useUpdateEmployee(id);
  const [formError, setFormError] = useState<string | null>(null);

  const profile = profileQuery.data;
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    values: toFormValues(profile),
  });

  const cancelHref = `/employees/${id}`;

  if (profileQuery.isPending) return { status: 'loading' };
  if (profileQuery.isError) {
    if (getErrorStatus(profileQuery.error) === 404) return { status: 'notFound' };
    return {
      status: 'error',
      message: isNetworkError(profileQuery.error)
        ? NETWORK_ERROR_MESSAGE
        : 'Could not load this profile. Please try again.',
    };
  }
  // Not pending and not error → the query has resolved. This also narrows the
  // separately-captured `profile` const from `EmployeeProfile | undefined`.
  if (!profile) return { status: 'loading' };

  if (profile.editableFields.length === 0) {
    return { status: 'denied', cancelHref };
  }

  const can = (field: string) => profile.editableFields.includes(field);

  // A native <select> can only preselect a value whose <option> already exists.
  // Wait for the option sources a rendered select needs before showing the form,
  // otherwise the current department/manager would fall back to the first option
  // and get silently cleared on save.
  const optionsReady =
    (!can('departmentId') || !departmentsQuery.isPending) &&
    (!can('managerId') || !managersQuery.isPending);
  if (!optionsReady) return { status: 'loading' };

  const managerOptions =
    managersQuery.data?.data.filter((e) => e.id !== profile.id) ?? [];
  const departmentOptions = departmentsQuery.data ?? [];

  const onSubmit = handleSubmit((values) => {
    setFormError(null);

    const body: UpdateEmployeeInput = {};
    if (can('name')) body.name = values.name;
    if (can('email')) body.email = values.email;
    if (can('phone')) body.phone = emptyToNull(values.phone);
    if (can('image')) body.image = emptyToNull(values.image);
    if (can('jobTitle')) body.jobTitle = emptyToNull(values.jobTitle);
    if (can('hireDate')) body.hireDate = values.hireDate === '' ? null : values.hireDate;
    if (can('contractType')) {
      body.contractType = values.contractType === '' ? null : values.contractType;
    }
    if (can('departmentId')) {
      body.departmentId = values.departmentId === '' ? null : values.departmentId;
    }
    if (can('managerId')) {
      body.managerId = values.managerId === '' ? null : values.managerId;
    }

    updateMutation.mutate(body, {
      onSuccess: () => navigate(`/employees/${id}`),
      onError: (err) => {
        if (isNetworkError(err)) {
          setFormError(NETWORK_ERROR_MESSAGE);
          return;
        }
        if (getErrorStatus(err) === 409) {
          setError('email', {
            message: 'An account with that email already exists.',
          });
          return;
        }
        setFormError('Could not save changes. Please check the details and try again.');
      },
    });
  });

  return {
    status: 'ready',
    profileName: profile.name,
    cancelHref,
    can,
    register,
    errors,
    onSubmit,
    isSaving: updateMutation.isPending,
    formError,
    departmentOptions,
    managerOptions,
  };
}
