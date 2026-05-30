import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import { ProtectedRoute } from '@/routes/ProtectedRoute';

vi.mock('@/lib/auth-client', () => ({ useSession: vi.fn() }));
import { useSession } from '@/lib/auth-client';

const mockSession = vi.mocked(useSession);

function renderAt(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<div>Protected Home</div>} />
          <Route path="/change-password" element={<div>Change Password Page</div>} />
        </Route>
        <Route path="/login" element={<div>Login</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

function session(value: { data: unknown; isPending: boolean }) {
  return value as unknown as ReturnType<typeof useSession>;
}

beforeEach(() => {
  mockSession.mockReset();
});

describe('ProtectedRoute', () => {
  it('shows a loading state while the session resolves', () => {
    mockSession.mockReturnValue(session({ data: undefined, isPending: true }));
    renderAt('/');
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('redirects an unauthenticated visitor to /login', () => {
    mockSession.mockReturnValue(session({ data: null, isPending: false }));
    renderAt('/');
    expect(screen.getByText('Login')).toBeInTheDocument();
  });

  it('forces a pending password change to the change-password page', () => {
    mockSession.mockReturnValue(
      session({ data: { user: { mustChangePassword: true } }, isPending: false }),
    );
    renderAt('/');
    expect(screen.getByText('Change Password Page')).toBeInTheDocument();
  });

  it('lets the change-password page itself through (no redirect loop)', () => {
    mockSession.mockReturnValue(
      session({ data: { user: { mustChangePassword: true } }, isPending: false }),
    );
    renderAt('/change-password');
    expect(screen.getByText('Change Password Page')).toBeInTheDocument();
  });

  it('renders the protected content for a settled session', () => {
    mockSession.mockReturnValue(
      session({ data: { user: { mustChangePassword: false } }, isPending: false }),
    );
    renderAt('/');
    expect(screen.getByText('Protected Home')).toBeInTheDocument();
  });
});
