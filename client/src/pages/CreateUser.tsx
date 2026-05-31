import { useCreateUserPage } from '@/hooks/useCreateUserPage';
import { ROLE_LABELS } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { FormField } from '@/components/form/FormField';
import { FieldError } from '@/components/form/FieldError';

export default function CreateUser() {
  const vm = useCreateUserPage();
  const { register, errors, created } = vm;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Create user</h1>
        <p className="muted-text">
          Add an account. The new hire gets a temporary password and must change
          it on first login.
        </p>
      </div>

      <Card className="max-w-md">
        <CardContent className="space-y-4 pt-6">
          {created && (
            <div className="space-y-1 rounded-md border border-input bg-muted/40 p-3 text-sm">
              <p className="font-medium">Account created for {created.email}</p>
              <p className="text-muted-foreground">
                Temporary password — share it with the new hire:
              </p>
              <code className="block rounded bg-background px-2 py-1 font-mono text-sm select-all">
                {created.tempPassword}
              </code>
            </div>
          )}

          <form onSubmit={vm.onSubmit} className="space-y-4" noValidate>
            <FormField
              label="Full name"
              htmlFor="name"
              error={errors.name?.message}
            >
              <Input
                id="name"
                autoComplete="off"
                aria-invalid={!!errors.name}
                {...register('name')}
              />
            </FormField>

            <FormField label="Email" htmlFor="email" error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                autoComplete="off"
                aria-invalid={!!errors.email}
                {...register('email')}
              />
            </FormField>

            <FormField label="Role" htmlFor="role" error={errors.role?.message}>
              <Select id="role" {...register('role')}>
                {Object.entries(ROLE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </FormField>

            <FieldError>{vm.formError}</FieldError>

            <Button type="submit" className="w-full" disabled={vm.isSaving}>
              {vm.isSaving ? 'Creating…' : 'Create user'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
