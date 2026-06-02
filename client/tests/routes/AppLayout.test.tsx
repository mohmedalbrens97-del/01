import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { AppLayout } from '@/routes/AppLayout';
import { Role } from '@/types';

const signOut = vi.fn();
vi.mock('@/lib/auth-client', () => ({
  useSession: vi.fn(),
  authClient: { signOut: () => signOut() },
}));
import { useSession } from '@/lib/auth-client';

const mockSession = vi.mocked(useSession);

function sessionFor(role: Role) {
  return {
    data: { user: { role, email: 'user@example.com', name: 'Ada Lovelace' } },
  } as unknown as ReturnType<typeof useSession>;
}

beforeEach(() => {
  mockSession.mockReset();
  signOut.mockReset();
});

describe('AppLayout', () => {
  it('shows the Admin menu with Create user only to admins', async () => {
    const user = userEvent.setup();
    mockSession.mockReturnValue(sessionFor(Role.Admin));
    render(
      <MemoryRouter>
        <AppLayout />
      </MemoryRouter>,
    );
    // "Create user" now lives inside the Admin dropdown — open it first.
    await user.click(screen.getByRole('button', { name: 'Admin' }));
    expect(
      await screen.findByRole('menuitem', { name: 'Create user' }),
    ).toBeInTheDocument();
  });

  it('hides the Admin menu from non-admins', async () => {
    const user = userEvent.setup();
    mockSession.mockReturnValue(sessionFor(Role.Employee));
    render(
      <MemoryRouter>
        <AppLayout />
      </MemoryRouter>,
    );
    expect(
      screen.queryByRole('button', { name: 'Admin' }),
    ).not.toBeInTheDocument();
    // Top-right now shows the user's name (in the avatar menu) rather than email.
    await user.click(screen.getByRole('button', { name: 'Account menu' }));
    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
  });

  it('shows the My profile link to every role', () => {
    mockSession.mockReturnValue(sessionFor(Role.Employee));
    render(
      <MemoryRouter>
        <AppLayout />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'My profile' })).toBeInTheDocument();
  });

  it('hides the Directory link from employees', () => {
    mockSession.mockReturnValue(sessionFor(Role.Employee));
    render(
      <MemoryRouter>
        <AppLayout />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: 'Directory' })).not.toBeInTheDocument();
  });

  it('shows the Directory link to managers and admins', () => {
    for (const role of [Role.Manager, Role.Admin]) {
      mockSession.mockReturnValue(sessionFor(role));
      const { unmount } = render(
        <MemoryRouter>
          <AppLayout />
        </MemoryRouter>,
      );
      expect(screen.getByRole('link', { name: 'Directory' })).toBeInTheDocument();
      unmount();
    }
  });

  it('signs out from the account menu', async () => {
    const user = userEvent.setup();
    mockSession.mockReturnValue(sessionFor(Role.Employee));
    render(
      <MemoryRouter>
        <AppLayout />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: 'Account menu' }));
    await user.click(await screen.findByRole('menuitem', { name: /sign out/i }));
    expect(signOut).toHaveBeenCalledOnce();
  });
});
