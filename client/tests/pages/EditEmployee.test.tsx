import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import EditEmployee from '@/pages/EditEmployee';
import type { EmployeeProfile as Profile } from '@/types';

vi.mock('@/hooks/useEmployees', () => ({
  useEmployee: vi.fn(),
  useUpdateEmployee: vi.fn(),
  useEmployeeList: vi.fn(),
}));
vi.mock('@/hooks/useDepartments', () => ({ useDepartments: vi.fn() }));
import {
  useEmployee,
  useUpdateEmployee,
  useEmployeeList,
} from '@/hooks/useEmployees';
import { useDepartments } from '@/hooks/useDepartments';

const mockEmployee = vi.mocked(useEmployee);
const mockUpdate = vi.mocked(useUpdateEmployee);
const mockList = vi.mocked(useEmployeeList);
const mockDepartments = vi.mocked(useDepartments);
const mutate = vi.fn();

function profileResult(profile: Partial<Profile>) {
  const base: Profile = {
    id: 'e1',
    name: 'Ada Lovelace',
    role: 'employee',
    jobTitle: 'Engineer',
    status: 'active',
    department: null,
    photo: null,
    editableFields: [],
    email: 'ada@example.com',
    phone: '+1 555 0100',
    hireDate: '',
    contractType: null,
    manager: null,
  };
  return {
    data: { ...base, ...profile },
    isPending: false,
    isError: false,
    error: null,
  } as unknown as ReturnType<typeof useEmployee>;
}

beforeEach(() => {
  mockEmployee.mockReset();
  mockUpdate.mockReset();
  mockList.mockReset();
  mockDepartments.mockReset();
  mutate.mockReset();
  mockUpdate.mockReturnValue({
    mutate,
    isPending: false,
  } as unknown as ReturnType<typeof useUpdateEmployee>);
  mockList.mockReturnValue({
    data: { data: [], page: 1, pageSize: 100, total: 0 },
  } as unknown as ReturnType<typeof useEmployeeList>);
  mockDepartments.mockReturnValue({
    data: [],
  } as unknown as ReturnType<typeof useDepartments>);
});

function renderEdit() {
  return render(
    <MemoryRouter>
      <EditEmployee />
    </MemoryRouter>,
  );
}

describe('EditEmployee', () => {
  it('renders only the self-editable fields and submits just those', async () => {
    const user = userEvent.setup();
    mockEmployee.mockReturnValue(
      profileResult({ editableFields: ['name', 'phone', 'image'] }),
    );
    renderEdit();

    expect(screen.getByLabelText('Full name')).toBeInTheDocument();
    expect(screen.getByLabelText('Phone')).toBeInTheDocument();
    // Admin-only fields must not be rendered for a self-editor.
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Job title')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => expect(mutate).toHaveBeenCalled());
    const body = mutate.mock.calls[0][0];
    expect(body).toMatchObject({ name: 'Ada Lovelace', phone: '+1 555 0100' });
    expect(body).not.toHaveProperty('email');
    expect(body).not.toHaveProperty('jobTitle');
  });

  it('renders admin fields and includes them on submit', async () => {
    const user = userEvent.setup();
    mockEmployee.mockReturnValue(
      profileResult({
        editableFields: [
          'name',
          'email',
          'phone',
          'image',
          'jobTitle',
          'departmentId',
          'managerId',
          'hireDate',
          'contractType',
        ],
      }),
    );
    renderEdit();

    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Job title')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => expect(mutate).toHaveBeenCalled());
    const body = mutate.mock.calls[0][0];
    expect(body).toMatchObject({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      jobTitle: 'Engineer',
    });
  });

  it('waits for option data before mounting admin selects', () => {
    // A select can only preselect a value whose option exists; until the
    // manager options load we must not render the form (else the value is lost).
    mockEmployee.mockReturnValue(
      profileResult({ editableFields: ['name', 'departmentId', 'managerId'] }),
    );
    mockList.mockReturnValue({
      isPending: true,
    } as unknown as ReturnType<typeof useEmployeeList>);
    renderEdit();

    expect(
      screen.getByRole('status', { name: /loading/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /save changes/i }),
    ).not.toBeInTheDocument();
  });

  it('shows a no-permission message when there are no editable fields', () => {
    mockEmployee.mockReturnValue(profileResult({ editableFields: [] }));
    renderEdit();
    expect(screen.getByText(/don't have permission/i)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /save changes/i }),
    ).not.toBeInTheDocument();
  });
});
