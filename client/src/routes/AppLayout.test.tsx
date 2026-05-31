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
    data: { user: { role, email: 'user@example.com' } },
  } as unknown as ReturnType<typeof useSession>;
}

beforeEach(() => {
  mockSession.mockReset();
  signOut.mockReset();
});

describe('AppLayout', () => {
  it('shows the Create user link only to admins', () => {
    mockSession.mockReturnValue(sessionFor(Role.Admin));
    render(
      <MemoryRouter>
        <AppLayout />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Create user' })).toBeInTheDocument();
  });

  it('hides the Create user link from non-admins', () => {
    mockSession.mockReturnValue(sessionFor(Role.Employee));
    render(
      <MemoryRouter>
        <AppLayout />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: 'Create user' })).not.toBeInTheDocument();
    expect(screen.getByText('user@example.com')).toBeInTheDocument();
  });

  it('shows Directory and My profile links to every role', () => {
    mockSession.mockReturnValue(sessionFor(Role.Employee));
    render(
      <MemoryRouter>
        <AppLayout />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Directory' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My profile' })).toBeInTheDocument();
  });

  it('signs out when the button is clicked', async () => {
    const user = userEvent.setup();
    mockSession.mockReturnValue(sessionFor(Role.Employee));
    render(
      <MemoryRouter>
        <AppLayout />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: /sign out/i }));
    expect(signOut).toHaveBeenCalledOnce();
  });
});
