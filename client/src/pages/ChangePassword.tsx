import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { isAxiosError } from 'axios';
import { useNavigate } from 'react-router-dom';
import { signOut, useSession } from '@/lib/auth-client';
import { useChangePassword } from '@/hooks/useChangePassword';
import {
  newPasswordField,
  currentPasswordField,
  confirmPasswordField,
  passwordsMatch,
  passwordsMatchError,
} from '@/lib/validation';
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
    currentPassword: currentPasswordField,
    newPassword: newPasswordField,
    confirmNewPassword: confirmPasswordField,
  })
  .refine(passwordsMatch, passwordsMatchError)
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export default function ChangePassword() {
  const navigate = useNavigate();
  const { data: session, refetch } = useSession();
  const changePasswordMutation = useChangePassword();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    changePasswordMutation.mutate(
      {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      },
      {
        onSuccess: () => {
          // The flag is now cleared in the DB; refresh the cached session so
          // ProtectedRoute lets us off the change-password page, then go home.
          // (mutate-level onSuccess isn't awaited, so chain rather than await.)
          void refetch().then(() => navigate('/', { replace: true }));
        },
        onError: (error) => {
          // No response = the request never reached the server.
          if (isAxiosError(error) && !error.response) {
            setFormError(
              'Could not reach the server. Check your connection and try again.',
            );
            return;
          }
          // A wrong current password is the expected failure — surface it on
          // that field.
          if (isAxiosError(error) && error.response?.status === 400) {
            const body = error.response.data as { error?: string } | null;
            if (body?.error === 'INVALID_CURRENT_PASSWORD') {
              setError('currentPassword', {
                message: 'Your current password is incorrect.',
              });
              return;
            }
          }
          setFormError('Could not change your password. Please try again.');
        },
      },
    );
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

        <Button
          type="submit"
          className="w-full"
          disabled={changePasswordMutation.isPending}
        >
          {changePasswordMutation.isPending ? 'Saving…' : 'Change password'}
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
