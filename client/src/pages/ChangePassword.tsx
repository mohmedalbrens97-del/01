import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { signOut, useSession } from '@/lib/auth-client';
import { apiFetch, NetworkError } from '@/lib/api';
import { newPasswordField } from '@/lib/validation';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { AuthCard } from '@/components/layout/AuthCard';
import { FormField } from '@/components/form/FormField';
import { FieldError } from '@/components/form/FieldError';

// Mirrors the server policy in server/src/validation/account.schema.ts. Keep the
// two in sync until a shared workspace holds one schema. Stricter-than-server is
// safe; looser would let the server reject a value the form accepted.
const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password').max(128),
    newPassword: newPasswordField,
    confirmNewPassword: z.string().min(1, 'Re-enter your new password'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'Passwords do not match',
    path: ['confirmNewPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export default function ChangePassword() {
  const navigate = useNavigate();
  const { data: session, refetch } = useSession();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);

    let res: Response;
    try {
      res = await apiFetch('/api/account/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        }),
      });
    } catch (err) {
      if (err instanceof NetworkError) {
        setFormError(
          'Could not reach the server. Check your connection and try again.',
        );
        return;
      }
      throw err;
    }

    if (res.ok) {
      // The flag is now cleared in the DB; refresh the cached session so
      // ProtectedRoute lets us off the change-password page, then go home.
      await refetch();
      navigate('/', { replace: true });
      return;
    }

    // A wrong current password is the expected failure — surface it on that field.
    if (res.status === 400) {
      const body = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (body?.error === 'INVALID_CURRENT_PASSWORD') {
        setError('currentPassword', {
          message: 'Your current password is incorrect.',
        });
        return;
      }
    }

    setFormError('Could not change your password. Please try again.');
  });

  return (
    <AuthCard
      title="Change your password"
      description={`Set a new password to finish signing in${
        session?.user.email ? ` as ${session.user.email}` : ''
      }.`}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormField
          label="Current password"
          htmlFor="currentPassword"
          error={errors.currentPassword?.message}
        >
          <PasswordInput
            id="currentPassword"
            autoComplete="current-password"
            aria-invalid={!!errors.currentPassword}
            {...register('currentPassword')}
          />
        </FormField>

        <FormField
          label="New password"
          htmlFor="newPassword"
          error={errors.newPassword?.message}
        >
          <PasswordInput
            id="newPassword"
            autoComplete="new-password"
            aria-invalid={!!errors.newPassword}
            {...register('newPassword')}
          />
        </FormField>

        <FormField
          label="Confirm new password"
          htmlFor="confirmNewPassword"
          error={errors.confirmNewPassword?.message}
        >
          <PasswordInput
            id="confirmNewPassword"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmNewPassword}
            {...register('confirmNewPassword')}
          />
        </FormField>

        <FieldError>{formError}</FieldError>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Change password'}
        </Button>
      </form>

      <Button
        type="button"
        variant="link"
        className="mt-2 h-auto w-full p-0 text-xs text-muted-foreground"
        onClick={() => signOut()}
      >
        Sign in as a different user
      </Button>
    </AuthCard>
  );
}
