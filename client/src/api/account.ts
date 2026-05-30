import { api } from '@/lib/axios';

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

// Self-service password change. Resolves on 200; axios throws on non-2xx (the
// caller inspects the AxiosError — a 400 with INVALID_CURRENT_PASSWORD means the
// current password was wrong).
export async function changePassword(input: ChangePasswordInput): Promise<void> {
  await api.post('/api/account/change-password', input);
}
