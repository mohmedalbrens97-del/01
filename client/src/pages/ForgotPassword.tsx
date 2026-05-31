import { Link } from 'react-router-dom';
import { useForgotPassword } from '@/hooks/useForgotPassword';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AuthCard } from '@/components/layout/AuthCard';
import { FormField } from '@/components/form/FormField';
import { FieldError } from '@/components/form/FieldError';

export default function ForgotPassword() {
  const vm = useForgotPassword();
  const { register, errors } = vm;

  return (
    <AuthCard
      title="Reset your password"
      description={
        vm.sent
          ? 'Check your inbox for the reset link.'
          : 'Enter your email and we’ll send you a reset link.'
      }
    >
      {vm.sent ? (
        <div className="space-y-4">
          <p className="muted-text">
            If an account exists for that email, a password reset link is on its
            way. The link expires in 1 hour.
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link to="/login">Back to sign in</Link>
          </Button>
        </div>
      ) : (
        <>
          <form onSubmit={vm.onSubmit} className="space-y-4" noValidate>
            <FormField
              label="Email"
              htmlFor="email"
              error={errors.email?.message}
            >
              <Input
                id="email"
                type="email"
                autoComplete="email"
                aria-invalid={!!errors.email}
                {...register('email')}
              />
            </FormField>

            <FieldError>{vm.formError}</FieldError>

            <Button type="submit" className="w-full" disabled={vm.isSubmitting}>
              {vm.isSubmitting ? 'Sending…' : 'Send reset link'}
            </Button>
          </form>

          <Button
            asChild
            variant="link"
            className="mt-2 h-auto w-full p-0 text-xs text-muted-foreground"
          >
            <Link to="/login">Back to sign in</Link>
          </Button>
        </>
      )}
    </AuthCard>
  );
}
