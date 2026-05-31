import { Link } from 'react-router-dom';
import { useEditEmployee } from '@/hooks/useEditEmployee';
import { CONTRACT_TYPE_LABELS } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { FormField } from '@/components/form/FormField';
import { FieldError } from '@/components/form/FieldError';

// Loading placeholder shaped like the edit form: a heading, then a card with a
// stack of label + field rows and the action buttons. Covers both the initial
// profile load and the wait for admin select options.
function EditFormSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading">
      <div className="space-y-1">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-32" />
      </div>
      <Card className="max-w-md">
        <CardContent className="space-y-4 pt-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
          <div className="flex gap-3 pt-2">
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-9 w-20" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function EditEmployee() {
  const vm = useEditEmployee();

  if (vm.status === 'loading') return <EditFormSkeleton />;
  if (vm.status === 'notFound') {
    return <p className="muted-text">Employee not found.</p>;
  }
  if (vm.status === 'error') return <p className="form-error">{vm.message}</p>;
  if (vm.status === 'denied') {
    return (
      <div className="space-y-3">
        <p className="muted-text">
          You don't have permission to edit this profile.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link to={vm.cancelHref}>Back to profile</Link>
        </Button>
      </div>
    );
  }

  const { can, register, errors } = vm;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Edit profile</h1>
        <p className="muted-text">{vm.profileName}</p>
      </div>

      <Card className="max-w-md">
        <CardContent className="space-y-4 pt-6">
          <form onSubmit={vm.onSubmit} className="space-y-4" noValidate>
            {can('name') && (
              <FormField
                label="Full name"
                htmlFor="name"
                error={errors.name?.message}
              >
                <Input
                  id="name"
                  aria-invalid={!!errors.name}
                  {...register('name')}
                />
              </FormField>
            )}

            {can('email') && (
              <FormField
                label="Email"
                htmlFor="email"
                error={errors.email?.message}
              >
                <Input
                  id="email"
                  type="email"
                  aria-invalid={!!errors.email}
                  {...register('email')}
                />
              </FormField>
            )}

            {can('phone') && (
              <FormField
                label="Phone"
                htmlFor="phone"
                error={errors.phone?.message}
              >
                <Input
                  id="phone"
                  aria-invalid={!!errors.phone}
                  {...register('phone')}
                />
              </FormField>
            )}

            {can('image') && (
              <FormField
                label="Photo URL"
                htmlFor="image"
                error={errors.image?.message}
              >
                <Input
                  id="image"
                  aria-invalid={!!errors.image}
                  {...register('image')}
                />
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
                  {vm.departmentOptions.map((d) => (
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
                  {vm.managerOptions.map((m) => (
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
                  {Object.entries(CONTRACT_TYPE_LABELS).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </Select>
              </FormField>
            )}

            <FieldError>{vm.formError}</FieldError>

            <div className="flex gap-3">
              <Button type="submit" disabled={vm.isSaving}>
                {vm.isSaving ? 'Saving…' : 'Save changes'}
              </Button>
              <Button asChild variant="outline" type="button">
                <Link to={vm.cancelHref}>Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
