import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AxiosError } from 'axios';

import LeaveBalance from '@/pages/LeaveBalance';
import type { BalanceResponse } from '@/types';

const CURRENT_YEAR = new Date().getFullYear();

vi.mock('@/lib/auth-client', () => ({ useSession: vi.fn() }));
vi.mock('@/hooks/useLeaves', () => ({
  useLeaveBalance: vi.fn(),
  useSetAllowance: vi.fn(),
}));
import { useSession } from '@/lib/auth-client';
import { useLeaveBalance, useSetAllowance } from '@/hooks/useLeaves';

const mockSession = vi.mocked(useSession);
const mockBalance = vi.mocked(useLeaveBalance);
const mockSetAllowance = vi.mocked(useSetAllowance);
const setMutate = vi.fn();

const payload: BalanceResponse = {
  year: CURRENT_YEAR,
  balances: [
    {
      leaveType: { id: 'lt_annual', name: 'Annual', color: null },
      year: CURRENT_YEAR,
      allocated: 20,
      used: 5,
      available: 15,
    },
  ],
};

function balanceResult(overrides = {}) {
  return {
    data: payload,
    isPending: false,
    isError: false,
    error: null,
    ...overrides,
  } as unknown as ReturnType<typeof useLeaveBalance>;
}

function setRole(role: string | undefined) {
  mockSession.mockReturnValue({
    data: role ? { user: { role } } : null,
  } as unknown as ReturnType<typeof useSession>);
}

beforeEach(() => {
  mockSession.mockReset();
  mockBalance.mockReset();
  mockSetAllowance.mockReset();
  setMutate.mockReset();
  mockSetAllowance.mockReturnValue({
    mutate: setMutate,
    isPending: false,
    variables: undefined,
  } as unknown as ReturnType<typeof useSetAllowance>);
});

// Render at an employee-scoped route so :employeeId is present.
function renderAt(path = '/leave/balance/emp1') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/leave/balance" element={<LeaveBalance />} />
        <Route path="/leave/balance/:employeeId" element={<LeaveBalance />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('LeaveBalance', () => {
  it('shows allocated / used / remaining per type', () => {
    setRole('employee');
    mockBalance.mockReturnValue(balanceResult());
    renderAt('/leave/balance');

    // thead / tbody / tfoot all expose role=rowgroup; scope to the body so the
    // totals footer (which mirrors this single row's numbers) doesn't collide.
    const table = screen.getByRole('table');
    const [, body, footer] = within(table).getAllByRole('rowgroup');
    expect(within(body).getByText('Annual')).toBeInTheDocument();
    expect(within(body).getByText('20')).toBeInTheDocument(); // allocated
    expect(within(body).getByText('5')).toBeInTheDocument(); // used
    expect(within(body).getByText('15')).toBeInTheDocument(); // remaining
    // Totals row sums the column (one row here, so it mirrors the values).
    expect(within(footer).getByText('Total')).toBeInTheDocument();
    expect(within(footer).getByText('15')).toBeInTheDocument();
  });

  it('is read-only for a non-admin (no allocation input)', () => {
    setRole('manager');
    mockBalance.mockReturnValue(balanceResult());
    renderAt();
    expect(
      screen.queryByLabelText(/allocated days for annual/i),
    ).not.toBeInTheDocument();
  });

  it('lets an admin edit an allocation and saves it', async () => {
    const user = userEvent.setup();
    setRole('admin');
    mockBalance.mockReturnValue(balanceResult());
    renderAt('/leave/balance/emp1');

    const input = screen.getByLabelText(/allocated days for annual/i);
    await user.clear(input);
    await user.type(input, '25');
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    expect(setMutate).toHaveBeenCalledWith(
      { leaveTypeId: 'lt_annual', year: CURRENT_YEAR, allocated: 25 },
      expect.anything(),
    );
  });

  it('refetches when the year changes', async () => {
    const user = userEvent.setup();
    setRole('admin');
    mockBalance.mockReturnValue(balanceResult());
    renderAt('/leave/balance/emp1');

    await user.selectOptions(
      screen.getByRole('combobox', { name: /year/i }),
      String(CURRENT_YEAR - 1),
    );

    expect(mockBalance).toHaveBeenCalledWith('emp1', CURRENT_YEAR - 1);
  });

  it('shows the forbidden state on a 403', () => {
    setRole('employee');
    const err = new AxiosError('forbidden');
    err.response = { status: 403 } as never;
    mockBalance.mockReturnValue(
      balanceResult({ data: undefined, isError: true, error: err }),
    );
    renderAt();
    expect(
      screen.getByText(/do not have access to this balance/i),
    ).toBeInTheDocument();
  });
});
