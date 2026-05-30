import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { signIn, useSession } from '@/lib/auth-client';
import { emailField } from '@/lib/validation';
import { retryAfterMessage } from '@/lib/rate-limit';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { AuthCard } from '@/components/layout/AuthCard';
import { FormField } from '@/components/form/FormField';
import { FieldError } from '@/components/form/FieldError';

const loginSchema = z.object({
  email: emailField,
  // min(1) only — login must accept whatever the account's password is; strength
  // rules belong on the change/reset forms, not here (raising it would leak the
  // policy and could reject valid logins). max(128) matches Better Auth's own cap
  // and bounds the payload. No .trim(): passwords may contain leading/trailing
  // spaces by design.
  password: z
    .string()
    .min(1, 'Password is required')
    .max(128, 'Password is too long'),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: session, isPending } = useSession();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  // Already signed in → send them where they were headed (or home).
  // ProtectedRoute handles the mustChangePassword redirect from there.
  if (!isPending && session) {
    const from = (location.state as { from?: { pathname?: string } } | null)
      ?.from?.pathname;
    return <Navigate to={from ?? '/'} replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    await signIn.email(
      { email: values.email, password: values.password },
      {
        onSuccess: () => navigate('/', { replace: true }),
        onError: (ctx) => {
          // 429 = the per-IP sign-in cap in auth.ts was hit. Show a distinct
          // lockout message with the wait time from the X-Retry-After header
          // (exposed via CORS in server/app.ts).
          if (ctx.error.status === 429) {
            setFormError(
              retryAfterMessage(
                ctx.response.headers,
                'Too many sign-in attempts.',
              ),
            );
            return;
          }
          setFormError(
            ctx.error.message || 'Unable to sign in. Check your credentials.',
          );
        },
      },
    );
  });

  return (
    <AuthCard title="Sign in" description="HR Portal — enter your credentials">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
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

        <FieldError>{formError}</FieldError>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <div className="mt-4 text-center">
        <Link
          to="/forgot-password"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Forgot your password?
        </Link>
      </div>
    </AuthCard>
  );
}
