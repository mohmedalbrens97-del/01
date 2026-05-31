import { Link, Navigate } from 'react-router-dom';
import { useLogin } from '@/hooks/useLogin';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { AuthCard } from '@/components/layout/AuthCard';
import { FormField } from '@/components/form/FormField';
import { FieldError } from '@/components/form/FieldError';

export default function Login() {
  const vm = useLogin();

  if (vm.redirectTo) return <Navigate to={vm.redirectTo} replace />;

  const { register, errors } = vm;

  return (
    <AuthCard title="Sign in" description="HR Portal — enter your credentials">
      <form onSubmit={vm.onSubmit} className="space-y-4" noValidate>
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            {...register('email')}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="password"
          error={errors.password?.message}
        >
          <PasswordInput
            id="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...register('password')}
          />
        </FormField>

        <FieldError>{vm.formError}</FieldError>

        <Button type="submit" className="w-full" disabled={vm.isSubmitting}>
          {vm.isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <div className="mt-4 text-center">
        <Link
          to="/forgot-password"
          className="muted-text underline-offset-4 hover:underline"
        >
          Forgot your password?
        </Link>
      </div>
    </AuthCard>
  );
}
