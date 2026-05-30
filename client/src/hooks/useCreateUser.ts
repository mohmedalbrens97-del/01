import { useMutation } from '@tanstack/react-query';
import { createUser } from '@/api/users';

// TanStack Query mutation for admin account creation. Components read `isPending`
// for the submit button and handle the result per call via
// mutate(input, { onSuccess, onError }).
export function useCreateUser() {
  return useMutation({ mutationFn: createUser });
}
