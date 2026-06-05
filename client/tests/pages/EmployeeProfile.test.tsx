import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import EmployeeProfile from '@/pages/EmployeeProfile';
import type { EmployeeProfile as Profile } from '@/types';

vi.mock('@/hooks/useEmployees', () => ({ useEmployee: vi.fn() }));
// The profile hook reads the session to gate the admin offboard/reactivate UI.
vi.mock('@/lib/auth-client', () => ({ useSession: () => ({ data: undefined }) }));
import { useEmployee } from '@/hooks/useEmployees';

const mockEmployee = vi.mocked(useEmployee);

function profileResult(profile: Partial<Profile>) {
  const base: Profile = {
    id: 'e1',
    name: 'Ada Lovelace',
    role: 'employee',
    jobTitle: 'Engineer',
    status: 'active',
    department: { id: 'd1', name: 'Engineering' },
    photo: null,
    editableFields: [],
  };
  return {
    data: { ...base, ...profile },
    isPending: false,
    isError: false,
    error: null,
  } as unknown as ReturnType<typeof useEmployee>;
}

beforeEach(() => mockEmployee.mockReset());

function renderProfile() {
  return render(
    <MemoryRouter>
      <EmployeeProfile />
    </MemoryRouter>,
  );
}

describe('EmployeeProfile', () => {
  it('shows detail fields when the server returned them', () => {
    mockEmployee.mockReturnValue(
      profileResult({
        email: 'ada@example.com',
        phone: '+1 555 0100',
        contractType: 'full_time',
        editableFields: ['name', 'phone', 'image'],
      }),
    );
    renderProfile();

    expect(screen.getByText('ada@example.com')).toBeInTheDocument();
    expect(screen.getByText('+1 555 0100')).toBeInTheDocument();
    expect(screen.getByText('Full-time')).toBeInTheDocument();
  });

  it('shows an Edit link only when the viewer may edit', () => {
    mockEmployee.mockReturnValue(
      profileResult({ editableFields: ['name', 'phone', 'image'] }),
    );
    renderProfile();
    expect(screen.getByRole('link', { name: /edit/i })).toBeInTheDocument();
  });

  it('hides the Edit link and detail fields for an unrelated viewer', () => {
    mockEmployee.mockReturnValue(profileResult({ editableFields: [] }));
    renderProfile();

    expect(screen.queryByRole('link', { name: /edit/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/@example\.com/)).not.toBeInTheDocument();
  });
});
