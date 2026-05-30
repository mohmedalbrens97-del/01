import { api } from '@/lib/axios';
import type { CreateUserInput, CreatedUserResponse } from '@/types';

// Admin-only account creation. Returns the new user + the temp password to hand
// off; axios throws on non-2xx (a 409 means the email is already taken).
export async function createUser(
  input: CreateUserInput,
): Promise<CreatedUserResponse> {
  const res = await api.post<CreatedUserResponse>('/api/admin/users', input);
  return res.data;
}
