import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const apiUrl = import.meta.env.VITE_API_URL;
if (!apiUrl)
  throw new Error('VITE_API_URL is not defined — add it to client/.env');

// Mirrors the server schema in server/src/routes/admin.ts.
const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name is too long'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email is too long')
    .pipe(z.email('Enter a valid email address')),
  role: z.enum(['employee', 'manager', 'admin']),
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
  const [created, setCreated] = useState<CreatedUser | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { name: '', email: '', role: 'employee' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);

    let res: Response;
    try {
      res = await fetch(`${apiUrl}/api/admin/users`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
    } catch {
      setFormError(
        'Could not reach the server. Check your connection and try again.',
      );
      return;
    }

    if (res.status === 201) {
      const body = (await res.json()) as {
        user: { email: string; name: string; role: string };
        tempPassword: string;
      };
      setCreated({ ...body.user, tempPassword: body.tempPassword });
      reset();
      return;
    }

    if (res.status === 409) {
      setError('email', {
        message: 'An account with that email already exists.',
      });
      return;
    }

    setFormError(
      'Could not create the account. Please check the details and try again.',
    );
  });

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Create user</CardTitle>
          <CardDescription>
            Add an account. The new hire gets a temporary password and must
            change it on first login.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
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
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                autoComplete="off"
                aria-invalid={!!errors.name}
                {...register('name')}
              />
              {errors.name && (
                <p className="text-sm text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="off"
                aria-invalid={!!errors.email}
                {...register('email')}
              />
              {errors.email && (
                <p className="text-sm text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <select id="role" className={selectClasses} {...register('role')}>
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
              {errors.role && (
                <p className="text-sm text-destructive">
                  {errors.role.message}
                </p>
              )}
            </div>

            {formError && (
              <p className="text-sm text-destructive">{formError}</p>
            )}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating…' : 'Create user'}
            </Button>
          </form>

          <Button
            asChild
            variant="link"
            className="h-auto w-full p-0 text-xs text-muted-foreground"
          >
            <Link to="/">Back to dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
