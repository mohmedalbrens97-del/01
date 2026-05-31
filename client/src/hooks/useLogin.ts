import { useState } from 'react';
import { useForm, type UseFormRegister, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLocation, useNavigate } from 'react-router-dom';
import { signIn, useSession } from '@/lib/auth-client';
import { emailField, loginPasswordField } from '@/lib/validation';
import { retryAfterMessage } from '@/lib/rate-limit';

const loginSchema = z.object({
  email: emailField,
  password: loginPasswordField,
});
type LoginValues = z.infer<typeof loginSchema>;

interface LoginViewModel {
  // When set, the page should redirect here instead of rendering the form.
  redirectTo: string | null;
  register: UseFormRegister<LoginValues>;
  errors: FieldErrors<LoginValues>;
  onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  isSubmitting: boolean;
  formError: string | null;
}

// Controller for the Login page: session/redirect decision, form state and the
// sign-in submit (incl. the 429 rate-limit message). The page renders the form
// or a <Navigate> based on `redirectTo`.
export function useLogin(): LoginViewModel {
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
  let redirectTo: string | null = null;
  if (!isPending && session) {
    const from = (location.state as { from?: { pathname?: string } } | null)
      ?.from?.pathname;
    redirectTo = from ?? '/';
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
              retryAfterMessage(ctx.response.headers, 'Too many sign-in attempts.'),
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

  return { redirectTo, register, errors, onSubmit, isSubmitting, formError };
}
