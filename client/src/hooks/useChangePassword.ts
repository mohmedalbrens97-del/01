import { useMutation } from '@tanstack/react-query';
import { changePassword } from '@/api/account';

// TanStack Query mutation for the self-service password change. Components read
// `isPending` for the submit button and handle success/error per call via
// mutate(input, { onSuccess, onError }).
export function useChangePassword() {
  return useMutation({ mutationFn: changePassword });
}
