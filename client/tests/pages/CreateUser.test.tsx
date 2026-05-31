import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';

import CreateUser from '@/pages/CreateUser';

// useCreateUser returns a TanStack mutation; the page calls mutate(values,
// { onSuccess, onError }). Drive those callbacks directly — no server, no axios.
const mutate = vi.fn();
vi.mock('@/hooks/useCreateUser', () => ({
  useCreateUser: () => ({ mutate, isPending: false }),
}));

beforeEach(() => {
  mutate.mockReset();
});

describe('CreateUser', () => {
  it('creates a user and shows the handed-off temporary password', async () => {
    const user = userEvent.setup();
    mutate.mockImplementation((_values, handlers) => {
      handlers.onSuccess({
        user: { email: 'ada@example.com', name: 'Ada Lovelace', role: 'employee' },
        tempPassword: 'Temp-1234',
      });
    });
    render(<CreateUser />);

    await user.type(screen.getByLabelText('Full name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.click(screen.getByRole('button', { name: 'Create user' }));

    expect(await screen.findByText('Account created for ada@example.com')).toBeInTheDocument();
    expect(screen.getByText('Temp-1234')).toBeInTheDocument();
    expect(mutate).toHaveBeenCalledWith(
      { name: 'Ada Lovelace', email: 'ada@example.com', role: 'employee' },
      expect.anything(),
    );
  });

  it('maps a 409 conflict to a field error on email', async () => {
    const user = userEvent.setup();
    const conflict = new AxiosError('conflict', AxiosError.ERR_BAD_REQUEST);
    conflict.response = { status: 409 } as unknown as AxiosResponse;
    mutate.mockImplementation((_values, handlers) => handlers.onError(conflict));
    render(<CreateUser />);

    await user.type(screen.getByLabelText('Full name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'taken@example.com');
    await user.click(screen.getByRole('button', { name: 'Create user' }));

    expect(
      await screen.findByText('An account with that email already exists.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Account created/)).not.toBeInTheDocument();
  });

  it('blocks an invalid email client-side without calling the mutation', async () => {
    const user = userEvent.setup();
    render(<CreateUser />);

    await user.type(screen.getByLabelText('Full name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'not-an-email');
    await user.click(screen.getByRole('button', { name: 'Create user' }));

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(mutate).not.toHaveBeenCalled();
  });
});
