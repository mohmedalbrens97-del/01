import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import Dashboard from '@/pages/Dashboard';
import { Role } from '@/types';

vi.mock('@/lib/auth-client', () => ({ useSession: vi.fn() }));
import { useSession } from '@/lib/auth-client';

const mockSession = vi.mocked(useSession);

function session(user: { name?: string; role?: Role } | null) {
  return { data: user ? { user } : null } as unknown as ReturnType<typeof useSession>;
}

function renderDashboard() {
  return render(<Dashboard />, { wrapper: MemoryRouter });
}

beforeEach(() => {
  mockSession.mockReset();
});

describe('Dashboard', () => {
  it('greets the user by first name and shows their role label', () => {
    mockSession.mockReturnValue(session({ name: 'Ada Lovelace', role: Role.Admin }));
    renderDashboard();
    expect(screen.getByText('Welcome back, Ada')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();
  });

  it('falls back to a generic greeting and the employee role when the session is empty', () => {
    mockSession.mockReturnValue(session(null));
    renderDashboard();
    expect(screen.getByText('Welcome back')).toBeInTheDocument();
    expect(screen.getByText('Employee')).toBeInTheDocument();
  });

  it('shows management quick actions only to admins and managers', () => {
    mockSession.mockReturnValue(session({ name: 'Ada', role: Role.Employee }));
    const { rerender } = renderDashboard();
    expect(screen.queryByText('Approvals')).not.toBeInTheDocument();

    mockSession.mockReturnValue(session({ name: 'Grace', role: Role.Manager }));
    rerender(<Dashboard />);
    expect(screen.getByText('Approvals')).toBeInTheDocument();
    expect(screen.getByText('Directory')).toBeInTheDocument();
  });
});
