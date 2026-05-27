import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { requestPasswordReset } from '@/lib/auth-client';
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

// Same email rules as Login: trim copy/paste whitespace, cap at the RFC 5321
// length, then validate format on the trimmed value.
const forgotSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email is too long')
    .pipe(z.email('Enter a valid email address')),
});

type ForgotValues = z.infer<typeof forgotSchema>;

// Mirrors Login's helper: X-Retry-After is a seconds count; round up so we never
// tell someone to retry too early.
function formatWait(seconds: number): string {
  if (seconds >= 60) {
    const minutes = Math.ceil(seconds / 60);
    return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  }
  return `${seconds} second${seconds === 1 ? '' : 's'}`;
}

export default function ForgotPassword() {
  // Neutral confirmation flag. The server returns the same 200 whether or not
  // the email is registered, so we mirror that — never reveal account existence.
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    await requestPasswordReset(
      {
        email: values.email,
        // The auth server validates the token then redirects the browser back
        // here with ?token=… (or ?error=INVALID_TOKEN). Must be a trusted
        // origin — this is the client's own origin (CLIENT_URL in
        // trustedOrigins on the server).
        redirectTo: `${window.location.origin}/reset-password`,
      },
      {
        onSuccess: () => setSent(true),
        onError: (ctx) => {
          // 429 = reset requests were rate-limited; surface the wait time from
          // X-Retry-After (exposed via CORS in server/index.ts). Every other
          // failure collapses to the neutral confirmation so we never leak
          // whether the address exists or what went wrong server-side.
          if (ctx.error.status === 429) {
            const retryAfter = Number(
              ctx.response.headers.get('X-Retry-After'),
            );
            setFormError(
              Number.isFinite(retryAfter) && retryAfter > 0
                ? `Too many requests. Please wait ${formatWait(retryAfter)} and try again.`
                : 'Too many requests. Please wait a few minutes and try again.',
            );
            return;
          }
          setSent(true);
        },
      },
    );
  });

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Reset your password</CardTitle>
          <CardDescription>
            {sent
              ? 'Check your inbox for the reset link.'
              : 'Enter your email and we’ll send you a reset link.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                If an account exists for that email, a password reset link is on
                its way. The link expires in 1 hour.
              </p>
              <Button asChild variant="outline" className="w-full">
                <Link to="/login">Back to sign in</Link>
              </Button>
            </div>
          ) : (
            <>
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

                {formError && (
                  <p className="text-sm text-destructive">{formError}</p>
                )}

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Sending…' : 'Send reset link'}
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
        </CardContent>
      </Card>
    </main>
  );
}
