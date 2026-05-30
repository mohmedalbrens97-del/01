// Shared client data-shape interfaces. Declared here (not inline in the file that
// uses them) so the same object shapes can be imported anywhere they're needed.

// Request body for the self-service password change (POST /api/account/change-password).
export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

// Request body for admin account creation (POST /api/admin/users).
export interface CreateUserInput {
  name: string;
  email: string;
  role: 'employee' | 'manager' | 'admin';
}

// Response from admin account creation: the new user + the temp password to hand off.
export interface CreatedUserResponse {
  user: { id: string; email: string; name: string; role: string };
  tempPassword: string;
}

// The created-account summary shown on the CreateUser page after success.
export interface CreatedUser {
  email: string;
  name: string;
  role: string;
  tempPassword: string;
}
