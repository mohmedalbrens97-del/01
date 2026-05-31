import { useState } from 'react';
import { useForm, type UseFormRegister, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { signOut, useSession } from '@/lib/auth-client';
import { useChangePassword } from '@/hooks/useChangePassword';
import {
  isNetworkError,
  getErrorStatus,
  getErrorCode,
  NETWORK_ERROR_MESSAGE,
} from '@/lib/api-error';
import {
  newPasswordField,
  currentPasswordField,
  confirmPasswordField,
  passwordsMatch,
  passwordsMatchError,
} from '@/lib/validation';

// Mirrors the server policy in server/src/validation/account.schema.ts. Keep the
// two in sync until a shared workspace holds one schema. Stricter-than-server is
// safe; looser would let the server reject a value the form accepted.
const changePasswordSchema = z
  .object({
    currentPassword: currentPasswordField,
    newPassword: newPasswordField,
    confirmNewPassword: confirmPasswordField,
  })
  .refine(passwordsMatch, passwordsMatchError)
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

interface ChangePasswordViewModel {
  email: string | undefined;
  register: UseFormRegister<ChangePasswordValues>;
  errors: FieldErrors<ChangePasswordValues>;
  onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  isSaving: boolean;
  formError: string | null;
  onSignOut: () => void;
}

// Controller for the force/self-service Change Password page: form state, the
// submit (refresh session then go home), the wrong-current-password mapping and
// the sign-out escape hatch.
export function useChangePasswordPage(): ChangePasswordViewModel {
  const navigate = useNavigate();
  const { data: session, refetch } = useSession();
  const changePasswordMutation = useChangePassword();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    changePasswordMutation.mutate(
      {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      },
      {
        onSuccess: () => {
          // The flag is now cleared in the DB; refresh the cached session so
          // ProtectedRoute lets us off the change-password page, then go home.
          // (mutate-level onSuccess isn't awaited, so chain rather than await.)
          void refetch().then(() => navigate('/', { replace: true }));
        },
        onError: (error) => {
          if (isNetworkError(error)) {
            setFormError(NETWORK_ERROR_MESSAGE);
            return;
          }
          // A wrong current password is the expected failure — surface it on
          // that field.
          if (
            getErrorStatus(error) === 400 &&
            getErrorCode(error) === 'INVALID_CURRENT_PASSWORD'
          ) {
            setError('currentPassword', {
              message: 'Your current password is incorrect.',
            });
            return;
          }
          setFormError('Could not change your password. Please try again.');
        },
      },
    );
  });

  return {
    email: session?.user.email,
    register,
    errors,
    onSubmit,
    isSaving: changePasswordMutation.isPending,
    formError,
    onSignOut: () => void signOut(),
  };
}
