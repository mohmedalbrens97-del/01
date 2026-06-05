import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useEmployeeProfile } from '@/hooks/useEmployeeProfile';
import {
  CONTRACT_TYPE_LABELS,
  ROLE_LABELS,
  TERMINATION_TYPE_LABELS,
} from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmploymentStatusBadge } from '@/components/StatusBadge';
import { OffboardDialog } from '@/components/employee/OffboardDialog';
import { ReactivateButton } from '@/components/employee/ReactivateButton';

// One labeled detail row; renders nothing when there's no value.
function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  if (children === null || children === undefined || children === '')
    return null;
  return (
    <div className="grid grid-cols-3 gap-2 py-2">
      <dt className="muted-text">{label}</dt>
      <dd className="col-span-2">{children}</dd>
    </div>
  );
}

// Loading placeholder shaped like the profile card: avatar + name/subtitle in
// the header, then a stack of detail rows.
function ProfileSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading profile">
      <Card className="max-w-2xl">
        <CardHeader className="flex-row items-center gap-4">
          <Skeleton className="h-16 w-16 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="grid grid-cols-3 gap-2 py-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="col-span-2 h-4 w-40" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function EmployeeProfile() {
  const vm = useEmployeeProfile();

  if (vm.status === 'loading') return <ProfileSkeleton />;
  if (vm.status === 'notFound') {
    return <p className="muted-text">Employee not found.</p>;
  }
  if (vm.status === 'forbidden') {
    return (
      <p className="muted-text">You do not have access to this profile.</p>
    );
  }
  if (vm.status === 'error') return <p className="form-error">{vm.message}</p>;

  const { profile } = vm;

  return (
    <div className="space-y-6">
      <Card className="max-w-2xl">
        <CardHeader className="flex-row items-center gap-4">
          {profile.photo ? (
            <img
              src={profile.photo}
              alt=""
              className="h-16 w-16 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-xl font-medium text-muted-foreground">
              {profile.name.charAt(0).toUpperCase()}
            </span>
          )}
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                {profile.name}
              </h1>
              <EmploymentStatusBadge status={profile.status} />
            </div>
            <p className="muted-text">
              {profile.jobTitle ?? 'No job title'} · {ROLE_LABELS[profile.role]}
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={`/leave/balance/${profile.id}`}>Leave balance</Link>
            </Button>
            {vm.canEdit && (
              <Button asChild variant="outline" size="sm">
                <Link to={vm.editHref}>Edit</Link>
              </Button>
            )}
            {vm.canOffboard && (
              <OffboardDialog
                id={vm.id}
                employeeName={profile.name}
                directReportsCount={profile.directReportsCount}
              />
            )}
            {vm.canReactivate && <ReactivateButton id={vm.id} />}
          </div>
        </CardHeader>

        <CardContent>
          <dl className="divide-y">
            <DetailRow label="Department">{profile.department?.name}</DetailRow>
            <DetailRow label="Email">{profile.email}</DetailRow>
            <DetailRow label="Phone">{profile.phone}</DetailRow>
            <DetailRow label="Hire date">{profile.hireDate}</DetailRow>
            <DetailRow label="Contract">
              {profile.contractType
                ? CONTRACT_TYPE_LABELS[profile.contractType]
                : null}
            </DetailRow>
            <DetailRow label="Manager">{profile.manager?.name}</DetailRow>
            {/* Offboarding detail — only present for admins (server-gated). */}
            <DetailRow label="Offboarded">
              {profile.terminatedAt
                ? new Date(profile.terminatedAt).toLocaleDateString()
                : null}
            </DetailRow>
            <DetailRow label="Reason">
              {profile.terminationType
                ? TERMINATION_TYPE_LABELS[profile.terminationType]
                : null}
            </DetailRow>
            <DetailRow label="Note">{profile.terminationReason}</DetailRow>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
