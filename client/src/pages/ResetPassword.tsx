import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useSearchParams } from 'react-router-dom';
import { resetPassword } from '@/lib/auth-client';
import { newPasswordField } from '@/lib/validation';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { AuthCard } from '@/components/layout/AuthCard';
import { FormField } from '@/components/form/FormField';
import { FieldError } from '@/components/form/FieldError';

const resetSchema = z
  .object({
    newPassword: newPasswordField,
    confirmNewPassword: z.string().min(1, 'Re-enter your new password'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'Passwords do not match',
    path: ['confirmNewPassword'],
  });

type ResetValues = z.infer<typeof resetSchema>;

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  // The auth callback redirects here with ?error=INVALID_TOKEN when the link is
  // expired/used/bad; a missing token means the page was opened directly.
  const linkError = searchParams.get('error');

  const [done, setDone] = useState(false);
  // Starts invalid if the callback flagged the link or no token is present; the
  // submit can also flip it if the token expired between click and submit.
  const [tokenInvalid, setTokenInvalid] = useState(!token || !!linkError);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { newPassword: '', confirmNewPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    if (!token) {
      setTokenInvalid(true);
      return;
    }

    await resetPassword(
      { newPassword: values.newPassword, token },
      {
        onSuccess: () => setDone(true),
        onError: (ctx) => {
          // Length is already enforced by Zod within Better Auth's bounds, so a
          // 400 here means the token is invalid/expired — send the user back to
          // request a fresh link. Anything else is an unexpected transient error.
          if (ctx.error.status === 400) {
            setTokenInvalid(true);
            return;
          }
          setFormError('Could not reset your password. Please try again.');
        },
      },
    );
  });

  if (done) {
    return (
      <AuthCard
        title="Password updated"
        description="Your password has been changed. You can now sign in with your new password."
      >
        <Button asChild className="w-full">
          <Link to="/login">Go to sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  if (tokenInvalid) {
    return (
      <AuthCard
        title="Link expired"
        description="This reset link is invalid or has expired. Reset links are valid for 1 hour."
      >
        <Button asChild className="w-full">
          <Link to="/forgot-password">Request a new link</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Set a new password"
      description="Choose a new password for your account."
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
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
          {isSubmitting ? 'Saving…' : 'Reset password'}
        </Button>
      </form>
    </AuthCard>
  );
}
