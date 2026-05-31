import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import ForgotPassword from '@/pages/ForgotPassword';

// Better Auth's requestPasswordReset takes (options, { onSuccess, onError }).
const requestPasswordReset = vi.fn();
vi.mock('@/lib/auth-client', () => ({
  requestPasswordReset: (...args: unknown[]) => requestPasswordReset(...args),
}));

beforeEach(() => {
  requestPasswordReset.mockReset();
});

function renderPage() {
  render(
    <MemoryRouter>
      <ForgotPassword />
    </MemoryRouter>,
  );
}

describe('ForgotPassword', () => {
  it('shows a neutral confirmation after submitting a valid email', async () => {
    const user = userEvent.setup();
    requestPasswordReset.mockImplementation((_opts, handlers) => {
      handlers.onSuccess();
      return Promise.resolve();
    });
    renderPage();

    await user.type(screen.getByLabelText('Email'), 'user@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByText(/a password reset link is on its way/i)).toBeInTheDocument();
    expect(requestPasswordReset).toHaveBeenCalledOnce();
  });

  it('shows the same confirmation for an unknown address (no account enumeration)', async () => {
    const user = userEvent.setup();
    requestPasswordReset.mockImplementation((_opts, handlers) => {
      handlers.onError({ error: { status: 404 } });
      return Promise.resolve();
    });
    renderPage();

    await user.type(screen.getByLabelText('Email'), 'ghost@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByText(/a password reset link is on its way/i)).toBeInTheDocument();
  });

  it('blocks an invalid email client-side without calling the server', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('Email'), 'not-an-email');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });
});
