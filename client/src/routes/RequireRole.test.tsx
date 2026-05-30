import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import { RequireRole } from '@/routes/RequireRole';
import { Role } from '@/types';

// RequireRole reads the session purely on the client; mock it so no server is hit.
vi.mock('@/lib/auth-client', () => ({ useSession: vi.fn() }));
import { useSession } from '@/lib/auth-client';

const mockSession = vi.mocked(useSession);

// Render an admin-gated route and report which destination won.
function renderGuarded() {
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route element={<RequireRole role={Role.Admin} />}>
          <Route path="/admin" element={<div>Admin Area</div>} />
        </Route>
        <Route path="/" element={<div>Home</div>} />
        <Route path="/login" element={<div>Login</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

// Minimal session stub; only the fields RequireRole reads matter here.
function sessionFor(role: Role | null) {
  return {
    data: role ? { user: { role } } : null,
  } as unknown as ReturnType<typeof useSession>;
}

beforeEach(() => {
  mockSession.mockReset();
});

describe('RequireRole', () => {
  it('redirects an unauthenticated visitor to /login', () => {
    mockSession.mockReturnValue(sessionFor(null));
    renderGuarded();
    expect(screen.getByText('Login')).toBeInTheDocument();
  });

  it('redirects a signed-in non-admin to the home page', () => {
    mockSession.mockReturnValue(sessionFor(Role.Employee));
    renderGuarded();
    expect(screen.getByText('Home')).toBeInTheDocument();
  });

  it('renders the gated route for a matching role', () => {
    mockSession.mockReturnValue(sessionFor(Role.Admin));
    renderGuarded();
    expect(screen.getByText('Admin Area')).toBeInTheDocument();
  });
});
