import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { signIn, useSession } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const loginSchema = z.object({
  // Trim first so accidental copy/paste or autofill whitespace doesn't trip the
  // format check; cap length (RFC 5321 max) so an oversized string never reaches
  // the server. `.pipe()` runs the format check on the already-trimmed value, and
  // the trimmed value is what flows into signIn().
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email is too long')
    .pipe(z.email('Enter a valid email address')),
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

// Better Auth's `X-Retry-After` is a count of seconds; render it as a rounded,
// human-friendly wait. Rounds up so we never tell someone to retry too early.
function formatWait(seconds: number): string {
  if (seconds >= 60) {
    const minutes = Math.ceil(seconds / 60);
    return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  }
  return `${seconds} second${seconds === 1 ? '' : 's'}`;
}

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
          // (exposed via CORS in server/index.ts); fall back to a generic wait
          // if the header is missing or unreadable.
          if (ctx.error.status === 429) {
            const retryAfter = Number(
              ctx.response.headers.get('X-Retry-After'),
            );
            setFormError(
              Number.isFinite(retryAfter) && retryAfter > 0
                ? `Too many sign-in attempts. Please wait ${formatWait(retryAfter)} and try again.`
                : 'Too many sign-in attempts. Please wait a few minutes and try again.',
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
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>HR Portal — enter your credentials</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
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
              <Label htmlFor="password">Password</Label>
              <PasswordInput
                id="password"
                autoComplete="current-password"
                aria-invalid={!!errors.password}
                {...register('password')}
              />
              {errors.password && (
                <p className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            {formError && (
              <p className="text-sm text-destructive">{formError}</p>
            )}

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
        </CardContent>
      </Card>
    </main>
  );
}
