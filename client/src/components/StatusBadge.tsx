import {
  LeaveStatus,
  LEAVE_STATUS_LABELS,
  EmploymentStatus,
  EMPLOYMENT_STATUS_LABELS,
} from '@/types';
import { Badge, badgeVariants } from '@/components/ui/badge';
import type { VariantProps } from 'class-variance-authority';

type Tone = NonNullable<VariantProps<typeof badgeVariants>['tone']>;

// Maps each leave status to a badge tone. Keyed off the LeaveStatus union so a
// new status forces a colour decision here.
const STATUS_TONE: Record<LeaveStatus, Tone> = {
  [LeaveStatus.Pending]: 'amber',
  [LeaveStatus.Approved]: 'green',
  [LeaveStatus.Rejected]: 'red',
};

// Colored pill for a leave request's status, shared by My Leave and any other
// view that lists requests.
export function StatusBadge({ status }: { status: LeaveStatus }) {
  // `status` is a LeaveStatus union value, not external input — safe to index.
  /* eslint-disable security/detect-object-injection */
  return <Badge tone={STATUS_TONE[status]}>{LEAVE_STATUS_LABELS[status]}</Badge>;
  /* eslint-enable security/detect-object-injection */
}

// Tone per employment status: active is brand/teal, a former employee is inert.
const EMPLOYMENT_TONE: Record<EmploymentStatus, Tone> = {
  [EmploymentStatus.Active]: 'teal',
  [EmploymentStatus.Terminated]: 'neutral',
};

// Colored pill for an employee's lifecycle status, used on the directory and the
// profile header.
export function EmploymentStatusBadge({
  status,
}: {
  status: EmploymentStatus;
}) {
  // `status` is an EmploymentStatus union value, not external input.
  /* eslint-disable security/detect-object-injection */
  return (
    <Badge tone={EMPLOYMENT_TONE[status]}>
      {EMPLOYMENT_STATUS_LABELS[status]}
    </Badge>
  );
  /* eslint-enable security/detect-object-injection */
}
