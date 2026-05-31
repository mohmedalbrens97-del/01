import { Link } from 'react-router-dom';
import { useResetPassword } from '@/hooks/useResetPassword';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { AuthCard } from '@/components/layout/AuthCard';
import { FormField } from '@/components/form/FormField';
import { FieldError } from '@/components/form/FieldError';

export default function ResetPassword() {
  const vm = useResetPassword();

  if (vm.view === 'done') {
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

  if (vm.view === 'invalid') {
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

  const { register, errors } = vm;

  return (
    <AuthCard
      title="Set a new password"
      description="Choose a new password for your account."
    >
      <form onSubmit={vm.onSubmit} className="space-y-4" noValidate>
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

        <FieldError>{vm.formError}</FieldError>

        <Button type="submit" className="w-full" disabled={vm.isSubmitting}>
          {vm.isSubmitting ? 'Saving…' : 'Reset password'}
        </Button>
      </form>
    </AuthCard>
  );
}
