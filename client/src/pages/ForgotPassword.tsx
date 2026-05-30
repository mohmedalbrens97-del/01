import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { requestPasswordReset } from '@/lib/auth-client';
import { emailField } from '@/lib/validation';
import { retryAfterMessage } from '@/lib/rate-limit';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AuthCard } from '@/components/layout/AuthCard';
import { FormField } from '@/components/form/FormField';
import { FieldError } from '@/components/form/FieldError';

const forgotSchema = z.object({
  email: emailField,
});

type ForgotValues = z.infer<typeof forgotSchema>;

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
          // X-Retry-After (exposed via CORS in server/app.ts). Every other
          // failure collapses to the neutral confirmation so we never leak
          // whether the address exists or what went wrong server-side.
          if (ctx.error.status === 429) {
            setFormError(
              retryAfterMessage(ctx.response.headers, 'Too many requests.'),
            );
            return;
          }
          setSent(true);
        },
      },
    );
  });

  return (
    <AuthCard
      title="Reset your password"
      description={
        sent
          ? 'Check your inbox for the reset link.'
          : 'Enter your email and we’ll send you a reset link.'
      }
    >
      {sent ? (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            If an account exists for that email, a password reset link is on its
            way. The link expires in 1 hour.
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link to="/login">Back to sign in</Link>
          </Button>
        </div>
      ) : (
        <>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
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

            <FieldError>{formError}</FieldError>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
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
    </AuthCard>
  );
}
