import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import LeaveTypesConfig from '@/pages/LeaveTypesConfig';
import type { LeaveType } from '@/types';

// Drive the page through the leave-type hooks: the list hook feeds rows, the
// mutation hooks expose mutate() so we assert the converted payload without a
// server or axios.
const h = vi.hoisted(() => ({
  types: [] as LeaveType[],
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
  deactivateMutate: vi.fn(),
}));

vi.mock('@/hooks/useLeaveTypes', () => ({
  useLeaveTypeList: () => ({
    data: h.types,
    isPending: false,
    isError: false,
    error: null,
  }),
  useCreateLeaveType: () => ({ mutate: h.createMutate, isPending: false }),
  useUpdateLeaveType: () => ({ mutate: h.updateMutate, isPending: false }),
  useDeactivateLeaveType: () => ({ mutate: h.deactivateMutate, isPending: false }),
}));

beforeEach(() => {
  h.types = [
    {
      id: 'lt_1',
      name: 'Annual',
      defaultAllocation: 20,
      color: null,
      isActive: true,
    },
  ];
  h.createMutate.mockReset();
  h.updateMutate.mockReset();
  h.deactivateMutate.mockReset();
});

describe('LeaveTypesConfig', () => {
  it('lists existing leave types', () => {
    render(<LeaveTypesConfig />);
    expect(screen.getByText('Annual')).toBeInTheDocument();
    expect(screen.getByText('20')).toBeInTheDocument();
  });

  it('creates a type, converting the day count to a number and empty color to null', async () => {
    const user = userEvent.setup();
    render(<LeaveTypesConfig />);

    await user.type(screen.getByLabelText('Name'), 'Bereavement');
    const days = screen.getByLabelText('Default days per year');
    await user.clear(days);
    await user.type(days, '5');
    await user.click(screen.getByRole('button', { name: 'Add leave type' }));

    expect(h.createMutate).toHaveBeenCalledWith(
      { name: 'Bereavement', defaultAllocation: 5, color: null },
      expect.anything(),
    );
  });

  it('blocks an invalid hex color client-side without calling the mutation', async () => {
    const user = userEvent.setup();
    render(<LeaveTypesConfig />);

    await user.type(screen.getByLabelText('Name'), 'Study');
    await user.type(
      screen.getByLabelText('Calendar color (optional)'),
      'blue',
    );
    await user.click(screen.getByRole('button', { name: 'Add leave type' }));

    expect(
      await screen.findByText('Enter a valid hex color'),
    ).toBeInTheDocument();
    expect(h.createMutate).not.toHaveBeenCalled();
  });

  it('deactivates an active type by id', async () => {
    const user = userEvent.setup();
    render(<LeaveTypesConfig />);

    await user.click(screen.getByRole('button', { name: 'Deactivate' }));
    expect(h.deactivateMutate).toHaveBeenCalledWith('lt_1');
  });
});
