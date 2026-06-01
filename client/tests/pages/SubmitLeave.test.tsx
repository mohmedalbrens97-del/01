import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AxiosError } from 'axios';

import SubmitLeave from '@/pages/SubmitLeave';
import type { LeaveType } from '@/types';

const navigate = vi.fn();
vi.mock('react-router-dom', async (orig) => {
  const actual = await orig<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigate };
});

vi.mock('@/hooks/useLeaveTypes', () => ({ useLeaveTypeList: vi.fn() }));
vi.mock('@/hooks/useLeaves', () => ({
  useCreateLeave: vi.fn(),
  useLeaveBalance: vi.fn(),
}));
import { useLeaveTypeList } from '@/hooks/useLeaveTypes';
import { useCreateLeave, useLeaveBalance } from '@/hooks/useLeaves';

const mockTypes = vi.mocked(useLeaveTypeList);
const mockCreate = vi.mocked(useCreateLeave);
const mockBalance = vi.mocked(useLeaveBalance);
const mutate = vi.fn();

const types: LeaveType[] = [
  { id: 'lt_annual', name: 'Annual', defaultAllocation: 20, color: null, isActive: true },
  { id: 'lt_sick', name: 'Sick', defaultAllocation: 10, color: null, isActive: true },
];

function typesResult(overrides = {}) {
  return {
    data: types,
    isPending: false,
    isError: false,
    error: null,
    ...overrides,
  } as unknown as ReturnType<typeof useLeaveTypeList>;
}

beforeEach(() => {
  navigate.mockReset();
  mutate.mockReset();
  mockTypes.mockReset();
  mockCreate.mockReset();
  mockCreate.mockReturnValue({
    mutate,
    isPending: false,
  } as unknown as ReturnType<typeof useCreateLeave>);
  mockBalance.mockReset();
  // The remaining-days summary is optional chrome; default to no data.
  mockBalance.mockReturnValue({
    data: undefined,
  } as unknown as ReturnType<typeof useLeaveBalance>);
});

function renderPage() {
  return render(
    <MemoryRouter>
      <SubmitLeave />
    </MemoryRouter>,
  );
}

describe('SubmitLeave', () => {
  it('submits the entered values', async () => {
    const user = userEvent.setup();
    mockTypes.mockReturnValue(typesResult());
    mutate.mockImplementation((_input, handlers) => handlers.onSuccess?.());
    renderPage();

    await user.selectOptions(screen.getByLabelText('Leave type'), 'lt_annual');
    await user.type(screen.getByLabelText('Start date'), '2026-06-01');
    await user.type(screen.getByLabelText('End date'), '2026-06-05');
    await user.click(screen.getByRole('button', { name: /submit request/i }));

    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        leaveTypeId: 'lt_annual',
        startDate: '2026-06-01',
        endDate: '2026-06-05',
      }),
      expect.anything(),
    );
    expect(navigate).toHaveBeenCalledWith('/leave/mine');
  });

  it('rejects an end date before the start date without calling the API', async () => {
    const user = userEvent.setup();
    mockTypes.mockReturnValue(typesResult());
    renderPage();

    await user.selectOptions(screen.getByLabelText('Leave type'), 'lt_annual');
    await user.type(screen.getByLabelText('Start date'), '2026-06-10');
    await user.type(screen.getByLabelText('End date'), '2026-06-01');
    await user.click(screen.getByRole('button', { name: /submit request/i }));

    expect(
      await screen.findByText(/end date cannot be before the start date/i),
    ).toBeInTheDocument();
    expect(mutate).not.toHaveBeenCalled();
  });

  it('maps a LEAVE_OVERLAP response to a form-level error', async () => {
    const user = userEvent.setup();
    mockTypes.mockReturnValue(typesResult());
    const overlap = new AxiosError('conflict');
    overlap.response = {
      status: 409,
      data: { error: 'LEAVE_OVERLAP' },
    } as never;
    mutate.mockImplementation((_input, handlers) => handlers.onError?.(overlap));
    renderPage();

    await user.selectOptions(screen.getByLabelText('Leave type'), 'lt_sick');
    await user.type(screen.getByLabelText('Start date'), '2026-06-01');
    await user.type(screen.getByLabelText('End date'), '2026-06-02');
    await user.click(screen.getByRole('button', { name: /submit request/i }));

    expect(
      await screen.findByText(/already have a request that overlaps/i),
    ).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('shows a hint when no leave types are available', () => {
    mockTypes.mockReturnValue(typesResult({ data: [] }));
    renderPage();
    expect(
      screen.getByText(/no leave types are available/i),
    ).toBeInTheDocument();
  });
});
