import { useState } from 'react';
import { useForm, type UseFormRegister, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams } from 'react-router-dom';
import { resetPassword } from '@/lib/auth-client';
import {
  newPasswordField,
  confirmPasswordField,
  passwordsMatch,
  passwordsMatchError,
} from '@/lib/validation';

const resetSchema = z
  .object({
    newPassword: newPasswordField,
    confirmNewPassword: confirmPasswordField,
  })
  .refine(passwordsMatch, passwordsMatchError);
type ResetValues = z.infer<typeof resetSchema>;

interface ResetPasswordViewModel {
  view: 'done' | 'invalid' | 'form';
  register: UseFormRegister<ResetValues>;
  errors: FieldErrors<ResetValues>;
  onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  isSubmitting: boolean;
  formError: string | null;
}

// Controller for the Reset Password page: token/error parsing, the done/invalid
// lifecycle and the submit (a 400 means the token expired between click and
// submit). The page renders one of three views from `view`.
export function useResetPassword(): ResetPasswordViewModel {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  // The auth callback redirects here with ?error=INVALID_TOKEN when the link is
  // expired/used/bad; a missing token means the page was opened directly.
  const linkError = searchParams.get('error');

  const [done, setDone] = useState(false);
  // Starts invalid if the callback flagged the link or no token is present; the
  // submit can also flip it if the token expired between click and submit.
  const [tokenInvalid, setTokenInvalid] = useState(!token || !!linkError);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { newPassword: '', confirmNewPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    if (!token) {
      setTokenInvalid(true);
      return;
    }

    await resetPassword(
      { newPassword: values.newPassword, token },
      {
        onSuccess: () => setDone(true),
        onError: (ctx) => {
          // Length is already enforced by Zod within Better Auth's bounds, so a
          // 400 here means the token is invalid/expired — send the user back to
          // request a fresh link. Anything else is an unexpected transient error.
          if (ctx.error.status === 400) {
            setTokenInvalid(true);
            return;
          }
          setFormError('Could not reset your password. Please try again.');
        },
      },
    );
  });

  const view: ResetPasswordViewModel['view'] = done
    ? 'done'
    : tokenInvalid
      ? 'invalid'
      : 'form';

  return { view, register, errors, onSubmit, isSubmitting, formError };
}
