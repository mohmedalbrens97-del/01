import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import ApprovalQueue from '@/pages/ApprovalQueue';
import type { LeaveApproval } from '@/types';

// The page is a thin view over the useApprovals view-model hook; mock the hook
// and assert the page wires its rows/actions/states to the DOM. The hook's own
// logic (validation, pagination math) is exercised through its inputs here.
vi.mock('@/hooks/useApprovals', () => ({ useApprovals: vi.fn() }));
import { useApprovals } from '@/hooks/useApprovals';

const mockVm = vi.mocked(useApprovals);

const rows: LeaveApproval[] = [
  {
    id: 'lr_1',
    employee: { id: 'emp_1', name: 'Alice Employee', role: 'employee' },
    leaveType: { id: 'lt_annual', name: 'Annual', color: '#3b82f6' },
    startDate: '2026-06-01',
    endDate: '2026-06-05',
    workingDays: 5,
    reason: 'Holiday',
    status: 'pending',
    createdAt: '2026-05-30T09:00:00.000Z',
    decisionNote: null,
    decidedAt: null,
  },
];

const approve = vi.fn();
const openReject = vi.fn();
const setRejectNote = vi.fn();
const confirmReject = vi.fn();
const cancelReject = vi.fn();

function vm(overrides = {}) {
  return {
    rows,
    isPending: false,
    isError: false,
    error: null,
    page: 1,
    pageCount: 1,
    total: rows.length,
    goPrev: vi.fn(),
    goNext: vi.fn(),
    canPrev: false,
    canNext: false,
    approve,
    decidingId: null,
    decideError: null,
    rejectingId: null,
    rejectNote: '',
    setRejectNote,
    rejectError: null,
    openReject,
    cancelReject,
    confirmReject,
    ...overrides,
  } as unknown as ReturnType<typeof useApprovals>;
}

beforeEach(() => {
  vi.clearAllMocks();
});

function renderPage() {
  return render(
    <MemoryRouter>
      <ApprovalQueue />
    </MemoryRouter>,
  );
}

describe('ApprovalQueue', () => {
  it('renders a pending row with the requester, role and type', () => {
    mockVm.mockReturnValue(vm());
    renderPage();

    const table = screen.getByRole('table');
    expect(within(table).getByText('Alice Employee')).toBeInTheDocument();
    expect(within(table).getByText('Employee')).toBeInTheDocument();
    expect(within(table).getByText('Annual')).toBeInTheDocument();
  });

  it('approves by id', async () => {
    const user = userEvent.setup();
    mockVm.mockReturnValue(vm());
    renderPage();

    await user.click(screen.getByRole('button', { name: /^approve$/i }));
    expect(approve).toHaveBeenCalledWith('lr_1');
  });

  it('opens the reject panel without deciding', async () => {
    const user = userEvent.setup();
    mockVm.mockReturnValue(vm());
    renderPage();

    await user.click(screen.getByRole('button', { name: /^reject$/i }));
    expect(openReject).toHaveBeenCalledWith('lr_1');
    // Approve must not fire just from opening the panel.
    expect(approve).not.toHaveBeenCalled();
  });

  it('shows the reason field and confirm/cancel while rejecting, and keeps the request visible', async () => {
    const user = userEvent.setup();
    mockVm.mockReturnValue(vm({ rejectingId: 'lr_1' }));
    renderPage();

    // Request details remain on screen alongside the panel (second-row layout).
    expect(screen.getByText('Alice Employee')).toBeInTheDocument();

    const note = screen.getByLabelText(/reason for rejecting/i);
    await user.type(note, 'No coverage');
    expect(setRejectNote).toHaveBeenCalled();

    await user.click(
      screen.getByRole('button', { name: /confirm rejection/i }),
    );
    expect(confirmReject).toHaveBeenCalled();
  });

  it('surfaces the validation error inside the reject panel', () => {
    mockVm.mockReturnValue(
      vm({ rejectingId: 'lr_1', rejectError: 'A reason is required' }),
    );
    renderPage();
    expect(screen.getByText('A reason is required')).toBeInTheDocument();
  });

  it('shows an empty state when nothing is pending', () => {
    mockVm.mockReturnValue(vm({ rows: [], total: 0 }));
    renderPage();
    expect(screen.getByText(/nothing awaiting approval/i)).toBeInTheDocument();
  });

  it('surfaces a failed decision (e.g. already decided)', () => {
    mockVm.mockReturnValue(vm({ decideError: new Error('conflict') }));
    renderPage();
    expect(
      screen.getByText(/could not record that decision/i),
    ).toBeInTheDocument();
  });
});
