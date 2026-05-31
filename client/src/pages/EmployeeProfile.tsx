import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useEmployee } from '@/hooks/useEmployees';
import { CONTRACT_TYPE_LABELS, ROLE_LABELS } from '@/types';
import { getErrorStatus, isNetworkError, NETWORK_ERROR_MESSAGE } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

// One labeled detail row; renders nothing when there's no value.
function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  if (children === null || children === undefined || children === '') return null;
  return (
    <div className="grid grid-cols-3 gap-2 py-2">
      <dt className="muted-text">{label}</dt>
      <dd className="col-span-2">{children}</dd>
    </div>
  );
}

export default function EmployeeProfile() {
  const { id = 'me' } = useParams();
  const { data: profile, isPending, isError, error } = useEmployee(id);

  if (isPending) {
    return <p className="muted-text">Loading…</p>;
  }

  if (isError) {
    if (getErrorStatus(error) === 404) {
      return <p className="muted-text">Employee not found.</p>;
    }
    if (getErrorStatus(error) === 403) {
      return <p className="muted-text">You do not have access to this profile.</p>;
    }
    return (
      <p className="form-error">
        {isNetworkError(error)
          ? NETWORK_ERROR_MESSAGE
          : 'Could not load this profile. Please try again.'}
      </p>
    );
  }

  const canEdit = profile.editableFields.length > 0;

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
            <h1 className="text-2xl font-semibold tracking-tight">{profile.name}</h1>
            <p className="muted-text">
              {profile.jobTitle ?? 'No job title'} · {ROLE_LABELS[profile.role]}
            </p>
          </div>
          {canEdit && (
            <Button asChild variant="outline" size="sm">
              <Link to={`/employees/${id}/edit`}>Edit</Link>
            </Button>
          )}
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
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
