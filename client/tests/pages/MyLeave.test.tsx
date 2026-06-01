import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import MyLeave from '@/pages/MyLeave';
import type { MyLeaveResponse } from '@/types';

vi.mock('@/hooks/useLeaves', () => ({
  useMyLeave: vi.fn(),
  useCancelLeave: vi.fn(),
}));
import { useMyLeave, useCancelLeave } from '@/hooks/useLeaves';

const mockList = vi.mocked(useMyLeave);
const mockCancel = vi.mocked(useCancelLeave);
const cancelMutate = vi.fn();

const page: MyLeaveResponse = {
  data: [
    {
      id: 'lr_1',
      leaveType: { id: 'lt_annual', name: 'Annual', color: '#3b82f6' },
      startDate: '2026-06-01',
      endDate: '2026-06-05',
      workingDays: 5,
      reason: 'Holiday',
      status: 'pending',
      createdAt: '2026-05-30T09:00:00.000Z',
    },
    {
      id: 'lr_2',
      leaveType: { id: 'lt_sick', name: 'Sick', color: null },
      startDate: '2026-05-10',
      endDate: '2026-05-10',
      workingDays: 1,
      reason: null,
      status: 'approved',
      createdAt: '2026-05-08T09:00:00.000Z',
    },
  ],
  page: 1,
  pageSize: 20,
  total: 2,
};

function listResult(overrides = {}) {
  return {
    data: page,
    isPending: false,
    isError: false,
    error: null,
    ...overrides,
  } as unknown as ReturnType<typeof useMyLeave>;
}

beforeEach(() => {
  mockList.mockReset();
  mockCancel.mockReset();
  cancelMutate.mockReset();
  mockCancel.mockReturnValue({
    mutate: cancelMutate,
    isPending: false,
    variables: undefined,
  } as unknown as ReturnType<typeof useCancelLeave>);
});

function renderPage() {
  return render(
    <MemoryRouter>
      <MyLeave />
    </MemoryRouter>,
  );
}

describe('MyLeave', () => {
  it('renders a row per request with its status', () => {
    mockList.mockReturnValue(listResult());
    renderPage();

    const table = screen.getByRole('table');
    expect(within(table).getByText('Annual')).toBeInTheDocument();
    expect(within(table).getByText('Pending')).toBeInTheDocument();
    expect(within(table).getByText('Approved')).toBeInTheDocument();
  });

  it('offers Cancel only on pending rows and cancels by id', async () => {
    const user = userEvent.setup();
    mockList.mockReturnValue(listResult());
    renderPage();

    // Only the single pending request has a Cancel button.
    const cancelButtons = screen.getAllByRole('button', { name: /^cancel$/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    expect(cancelMutate).toHaveBeenCalledWith('lr_1');
  });

  it('passes the selected status filter to the query', async () => {
    const user = userEvent.setup();
    mockList.mockReturnValue(listResult());
    renderPage();

    await user.selectOptions(
      screen.getByRole('combobox', { name: /filter by status/i }),
      'approved',
    );

    expect(mockList).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'approved' }),
    );
  });

  it('shows an empty state when there are no requests', () => {
    mockList.mockReturnValue(
      listResult({ data: { ...page, data: [], total: 0 } }),
    );
    renderPage();
    expect(screen.getByText(/no leave requests yet/i)).toBeInTheDocument();
  });
});
