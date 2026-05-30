import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

import Dashboard from '@/pages/Dashboard';
import { Role } from '@/types';

vi.mock('@/lib/auth-client', () => ({ useSession: vi.fn() }));
import { useSession } from '@/lib/auth-client';

const mockSession = vi.mocked(useSession);

function session(user: { name?: string; role?: Role } | null) {
  return { data: user ? { user } : null } as unknown as ReturnType<typeof useSession>;
}

beforeEach(() => {
  mockSession.mockReset();
});

describe('Dashboard', () => {
  it('greets the user by name and shows their role', () => {
    mockSession.mockReturnValue(session({ name: 'Ada Lovelace', role: Role.Admin }));
    render(<Dashboard />);
    expect(screen.getByText('Welcome back, Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('Role: admin')).toBeInTheDocument();
  });

  it('falls back to a generic greeting and the employee role when the session is empty', () => {
    mockSession.mockReturnValue(session(null));
    render(<Dashboard />);
    expect(screen.getByText('Welcome back')).toBeInTheDocument();
    expect(screen.getByText(`Role: ${Role.Employee}`)).toBeInTheDocument();
  });
});
