import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { isAxiosError } from 'axios';
import { useCreateUser } from '@/hooks/useCreateUser';
import { nameField, emailField, roleField } from '@/lib/validation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { FormField } from '@/components/form/FormField';
import { FieldError } from '@/components/form/FieldError';

// Mirrors the server schema in server/src/validation/users.schema.ts.
const createUserSchema = z.object({
  name: nameField,
  email: emailField,
  role: roleField,
});

type CreateUserValues = z.infer<typeof createUserSchema>;

interface CreatedUser {
  email: string;
  name: string;
  role: string;
  tempPassword: string;
}

const selectClasses =
  'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none';

export default function CreateUser() {
  const createUserMutation = useCreateUser();
  const [created, setCreated] = useState<CreatedUser | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { name: '', email: '', role: 'employee' },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    createUserMutation.mutate(values, {
      onSuccess: (data) => {
        setCreated({ ...data.user, tempPassword: data.tempPassword });
        reset();
      },
      onError: (error) => {
        // No response = the request never reached the server.
        if (isAxiosError(error) && !error.response) {
          setFormError(
            'Could not reach the server. Check your connection and try again.',
          );
          return;
        }
        // The email is already taken — surface it on that field.
        if (isAxiosError(error) && error.response?.status === 409) {
          setError('email', {
            message: 'An account with that email already exists.',
          });
          return;
        }
        setFormError(
          'Could not create the account. Please check the details and try again.',
        );
      },
    });
  });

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

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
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
              <select id="role" className={selectClasses} {...register('role')}>
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </FormField>

            <FieldError>{formError}</FieldError>

            <Button
              type="submit"
              className="w-full"
              disabled={createUserMutation.isPending}
            >
              {createUserMutation.isPending ? 'Creating…' : 'Create user'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
