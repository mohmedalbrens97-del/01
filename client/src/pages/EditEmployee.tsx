import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useEmployee, useUpdateEmployee } from '@/hooks/useEmployees';
import { useEmployeeList } from '@/hooks/useEmployees';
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
import {
  CONTRACT_TYPE_LABELS,
  type EmployeeProfile,
  type UpdateEmployeeInput,
} from '@/types';
import { getErrorStatus, isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { FormField } from '@/components/form/FormField';
import { FieldError } from '@/components/form/FieldError';
import { useState } from 'react';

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

export default function EditEmployee() {
  const { id = 'me' } = useParams();
  const { data: profile, isPending, isError, error } = useEmployee(id);

  if (isPending) return <p className="muted-text">Loading…</p>;
  if (isError) {
    if (getErrorStatus(error) === 404) {
      return <p className="muted-text">Employee not found.</p>;
    }
    return (
      <p className="form-error">
        {isNetworkError(error)
          ? NETWORK_ERROR_MESSAGE
          : 'Could not load this profile. Please try again.'}
      </p>
    );
  }

  if (profile.editableFields.length === 0) {
    return (
      <div className="space-y-3">
        <p className="muted-text">You don't have permission to edit this profile.</p>
        <Button asChild variant="outline" size="sm">
          <Link to={`/employees/${id}`}>Back to profile</Link>
        </Button>
      </div>
    );
  }

  // Inner component so the form hook initializes from a loaded profile.
  return <EditForm id={id} profile={profile} />;
}

function EditForm({ id, profile }: { id: string; profile: EmployeeProfile }) {
  const navigate = useNavigate();
  const updateMutation = useUpdateEmployee(id);
  const [formError, setFormError] = useState<string | null>(null);

  const can = (field: string) => profile.editableFields.includes(field);

  // Manager options come from the directory; departments from their own list.
  const departmentsQuery = useDepartments();
  const managersQuery = useEmployeeList({ pageSize: 100 });
  const managerOptions =
    managersQuery.data?.data.filter((e) => e.id !== profile.id) ?? [];

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      name: profile.name,
      email: profile.email ?? '',
      phone: profile.phone ?? '',
      image: profile.photo ?? '',
      jobTitle: profile.jobTitle ?? '',
      hireDate: profile.hireDate ?? '',
      contractType: profile.contractType ?? '',
      departmentId: profile.department?.id ?? '',
      managerId: profile.manager?.id ?? '',
    },
  });

  // A native <select> can only preselect a value whose <option> already exists.
  // Wait for the option sources a rendered select needs before mounting the
  // form, otherwise the current department/manager would fall back to the first
  // option and get silently cleared on save.
  const optionsReady =
    (!can('departmentId') || !departmentsQuery.isPending) &&
    (!can('managerId') || !managersQuery.isPending);
  if (!optionsReady) return <p className="muted-text">Loading…</p>;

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

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Edit profile</h1>
        <p className="muted-text">{profile.name}</p>
      </div>

      <Card className="max-w-md">
        <CardContent className="space-y-4 pt-6">
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            {can('name') && (
              <FormField label="Full name" htmlFor="name" error={errors.name?.message}>
                <Input id="name" aria-invalid={!!errors.name} {...register('name')} />
              </FormField>
            )}

            {can('email') && (
              <FormField label="Email" htmlFor="email" error={errors.email?.message}>
                <Input
                  id="email"
                  type="email"
                  aria-invalid={!!errors.email}
                  {...register('email')}
                />
              </FormField>
            )}

            {can('phone') && (
              <FormField label="Phone" htmlFor="phone" error={errors.phone?.message}>
                <Input id="phone" aria-invalid={!!errors.phone} {...register('phone')} />
              </FormField>
            )}

            {can('image') && (
              <FormField label="Photo URL" htmlFor="image" error={errors.image?.message}>
                <Input id="image" aria-invalid={!!errors.image} {...register('image')} />
              </FormField>
            )}

            {can('jobTitle') && (
              <FormField
                label="Job title"
                htmlFor="jobTitle"
                error={errors.jobTitle?.message}
              >
                <Input
                  id="jobTitle"
                  aria-invalid={!!errors.jobTitle}
                  {...register('jobTitle')}
                />
              </FormField>
            )}

            {can('departmentId') && (
              <FormField label="Department" htmlFor="departmentId">
                <Select id="departmentId" {...register('departmentId')}>
                  <option value="">No department</option>
                  {departmentsQuery.data?.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}

            {can('managerId') && (
              <FormField label="Manager" htmlFor="managerId">
                <Select id="managerId" {...register('managerId')}>
                  <option value="">No manager</option>
                  {managerOptions.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}

            {can('hireDate') && (
              <FormField
                label="Hire date"
                htmlFor="hireDate"
                error={errors.hireDate?.message}
              >
                <Input id="hireDate" type="date" {...register('hireDate')} />
              </FormField>
            )}

            {can('contractType') && (
              <FormField label="Contract type" htmlFor="contractType">
                <Select id="contractType" {...register('contractType')}>
                  <option value="">Not set</option>
                  {Object.entries(CONTRACT_TYPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}

            <FieldError>{formError}</FieldError>

            <div className="flex gap-3">
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Saving…' : 'Save changes'}
              </Button>
              <Button asChild variant="outline" type="button">
                <Link to={`/employees/${id}`}>Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
