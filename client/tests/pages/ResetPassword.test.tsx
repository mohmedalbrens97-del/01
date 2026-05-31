import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import ResetPassword from '@/pages/ResetPassword';

// Better Auth's resetPassword takes (options, { onSuccess, onError }).
const resetPassword = vi.fn();
vi.mock('@/lib/auth-client', () => ({
  resetPassword: (...args: unknown[]) => resetPassword(...args),
}));

beforeEach(() => {
  resetPassword.mockReset();
});

function renderAt(entry: string) {
  render(
    <MemoryRouter initialEntries={[entry]}>
      <ResetPassword />
    </MemoryRouter>,
  );
}

describe('ResetPassword', () => {
  it('shows the expired/invalid state when the link has no token', () => {
    renderAt('/reset-password');
    expect(screen.getByText('Link expired')).toBeInTheDocument();
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it('shows the expired/invalid state when the server flags the token', () => {
    renderAt('/reset-password?token=abc&error=INVALID_TOKEN');
    expect(screen.getByText('Link expired')).toBeInTheDocument();
  });

  it('resets the password with the token and confirms success', async () => {
    const user = userEvent.setup();
    resetPassword.mockImplementation((_args, handlers) => {
      handlers.onSuccess();
      return Promise.resolve();
    });
    renderAt('/reset-password?token=abc');

    await user.type(screen.getByLabelText('New password'), 'Passw0rd');
    await user.type(screen.getByLabelText('Confirm new password'), 'Passw0rd');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(await screen.findByText('Password updated')).toBeInTheDocument();
    expect(resetPassword).toHaveBeenCalledWith(
      { newPassword: 'Passw0rd', token: 'abc' },
      expect.anything(),
    );
  });

  it('drops back to the expired state when the server rejects the token (400)', async () => {
    const user = userEvent.setup();
    resetPassword.mockImplementation((_args, handlers) => {
      handlers.onError({ error: { status: 400 } });
      return Promise.resolve();
    });
    renderAt('/reset-password?token=abc');

    await user.type(screen.getByLabelText('New password'), 'Passw0rd');
    await user.type(screen.getByLabelText('Confirm new password'), 'Passw0rd');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(await screen.findByText('Link expired')).toBeInTheDocument();
  });

  it('blocks a mismatched confirmation client-side', async () => {
    const user = userEvent.setup();
    renderAt('/reset-password?token=abc');

    await user.type(screen.getByLabelText('New password'), 'Passw0rd');
    await user.type(screen.getByLabelText('Confirm new password'), 'Different1');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(resetPassword).not.toHaveBeenCalled();
  });
});
