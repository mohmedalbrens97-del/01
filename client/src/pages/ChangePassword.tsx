import { useChangePasswordPage } from '@/hooks/useChangePasswordPage';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { AuthCard } from '@/components/layout/AuthCard';
import { FormField } from '@/components/form/FormField';
import { FieldError } from '@/components/form/FieldError';

export default function ChangePassword() {
  const vm = useChangePasswordPage();
  const { register, errors } = vm;

  return (
    <AuthCard
      title="Change your password"
      description={`Set a new password to finish signing in${
        vm.email ? ` as ${vm.email}` : ''
      }.`}
    >
      <form onSubmit={vm.onSubmit} className="space-y-4" noValidate>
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

        <FieldError>{vm.formError}</FieldError>

        <Button type="submit" className="w-full" disabled={vm.isSaving}>
          {vm.isSaving ? 'Saving…' : 'Change password'}
        </Button>
      </form>

      <Button
        type="button"
        variant="link"
        className="mt-2 h-auto w-full p-0 text-xs text-muted-foreground"
        onClick={vm.onSignOut}
      >
        Sign in as a different user
      </Button>
    </AuthCard>
  );
}
