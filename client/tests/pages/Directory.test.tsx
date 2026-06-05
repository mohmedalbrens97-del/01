import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import Directory from '@/pages/Directory';
import type { EmployeeListResponse } from '@/types';

vi.mock('@/hooks/useEmployees', () => ({ useEmployeeList: vi.fn() }));
vi.mock('@/hooks/useDepartments', () => ({ useDepartments: vi.fn() }));
// The directory hook reads the session to gate the admin-only "Former" toggle.
vi.mock('@/lib/auth-client', () => ({ useSession: () => ({ data: undefined }) }));
import { useEmployeeList } from '@/hooks/useEmployees';
import { useDepartments } from '@/hooks/useDepartments';

const mockList = vi.mocked(useEmployeeList);
const mockDepartments = vi.mocked(useDepartments);

const page: EmployeeListResponse = {
  data: [
    {
      id: 'e1',
      name: 'Ada Lovelace',
      role: 'employee',
      jobTitle: 'Engineer',
      status: 'active',
      department: { id: 'd1', name: 'Engineering' },
      photo: null,
    },
  ],
  page: 1,
  pageSize: 20,
  total: 1,
};

function listResult(overrides = {}) {
  return {
    data: page,
    isPending: false,
    isError: false,
    error: null,
    ...overrides,
  } as unknown as ReturnType<typeof useEmployeeList>;
}

beforeEach(() => {
  mockList.mockReset();
  mockDepartments.mockReset();
  mockDepartments.mockReturnValue({
    data: [{ id: 'd1', name: 'Engineering' }],
  } as unknown as ReturnType<typeof useDepartments>);
});

function renderDirectory() {
  return render(
    <MemoryRouter>
      <Directory />
    </MemoryRouter>,
  );
}

describe('Directory', () => {
  it('renders a row per employee with a link to the profile', () => {
    mockList.mockReturnValue(listResult());
    renderDirectory();

    const link = screen.getByRole('link', { name: 'Ada Lovelace' });
    expect(link).toHaveAttribute('href', '/employees/e1');
    // Scope to the table — "Engineering" also appears in the department filter.
    const table = screen.getByRole('table');
    expect(within(table).getByText('Engineer')).toBeInTheDocument();
    expect(within(table).getByText('Engineering')).toBeInTheDocument();
  });

  it('passes the selected department filter to the query', async () => {
    const user = userEvent.setup();
    mockList.mockReturnValue(listResult());
    renderDirectory();

    await user.selectOptions(
      screen.getByRole('combobox', { name: /filter by department/i }),
      'd1',
    );

    expect(mockList).toHaveBeenCalledWith(
      expect.objectContaining({ departmentId: 'd1' }),
    );
  });

  it('advances the page when Next is clicked', async () => {
    const user = userEvent.setup();
    mockList.mockReturnValue(listResult({ data: { ...page, total: 40 } }));
    renderDirectory();

    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(mockList).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
  });

  it('selects a row on click and clears it on a second click', async () => {
    const user = userEvent.setup();
    mockList.mockReturnValue(listResult());
    renderDirectory();

    // Click a non-link cell so the row toggles (the name link is exempt).
    const row = screen.getByText('Engineer').closest('tr') as HTMLElement;
    await user.click(screen.getByText('Engineer'));
    expect(row).toHaveAttribute('data-state', 'selected');

    await user.click(screen.getByText('Engineer'));
    expect(row).not.toHaveAttribute('data-state', 'selected');
  });

  it('keeps a row unselected when its profile link is clicked', async () => {
    const user = userEvent.setup();
    mockList.mockReturnValue(listResult());
    renderDirectory();

    const row = screen.getByRole('link', { name: 'Ada Lovelace' }).closest(
      'tr',
    ) as HTMLElement;
    await user.click(screen.getByRole('link', { name: 'Ada Lovelace' }));
    expect(row).not.toHaveAttribute('data-state', 'selected');
  });

  it('shows an empty state when there are no results', () => {
    mockList.mockReturnValue(listResult({ data: { ...page, data: [], total: 0 } }));
    renderDirectory();
    expect(screen.getByText(/no employees found/i)).toBeInTheDocument();
  });
});
