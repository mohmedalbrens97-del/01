import { useState } from 'react';
import { useForm, type UseFormRegister, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateUser } from '@/hooks/useCreateUser';
import { nameField, emailField, roleField } from '@/lib/validation';
import { isNetworkError, getErrorStatus, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { Role, type CreatedUser } from '@/types';

// Mirrors the server schema in server/src/validation/users.schema.ts.
const createUserSchema = z.object({
  name: nameField,
  email: emailField,
  role: roleField,
});
type CreateUserValues = z.infer<typeof createUserSchema>;

interface CreateUserViewModel {
  created: CreatedUser | null;
  register: UseFormRegister<CreateUserValues>;
  errors: FieldErrors<CreateUserValues>;
  onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  isSaving: boolean;
  formError: string | null;
}

// Controller for the admin Create User page: form state, the create mutation,
// the temp-password success panel and the duplicate-email mapping.
export function useCreateUserPage(): CreateUserViewModel {
  const createUserMutation = useCreateUser();
  const [created, setCreated] = useState<CreatedUser | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { name: '', email: '', role: Role.Employee },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    createUserMutation.mutate(values, {
      onSuccess: (data) => {
        setCreated({ ...data.user, tempPassword: data.tempPassword });
        reset();
      },
      onError: (error) => {
        if (isNetworkError(error)) {
          setFormError(NETWORK_ERROR_MESSAGE);
          return;
        }
        // The email is already taken — surface it on that field.
        if (getErrorStatus(error) === 409) {
          setError('email', {
            message: 'An account with that email already exists.',
          });
          return;
        }
        setFormError(
          'Could not create the account. Please check the details and try again.',
        );
      },
    });
  });

  return {
    created,
    register,
    errors,
    onSubmit,
    isSaving: createUserMutation.isPending,
    formError,
  };
}
