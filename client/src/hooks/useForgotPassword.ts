import { useState } from 'react';
import { useForm, type UseFormRegister, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { requestPasswordReset } from '@/lib/auth-client';
import { emailField } from '@/lib/validation';
import { retryAfterMessage } from '@/lib/rate-limit';

const forgotSchema = z.object({
  email: emailField,
});
type ForgotValues = z.infer<typeof forgotSchema>;

interface ForgotPasswordViewModel {
  sent: boolean;
  register: UseFormRegister<ForgotValues>;
  errors: FieldErrors<ForgotValues>;
  onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  isSubmitting: boolean;
  formError: string | null;
}

// Controller for the Forgot Password page. The server returns the same 200
// whether or not the email exists, so every outcome except a 429 rate-limit
// collapses to the neutral "sent" confirmation — never reveal account existence.
export function useForgotPassword(): ForgotPasswordViewModel {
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

  return { sent, register, errors, onSubmit, isSubmitting, formError };
}
