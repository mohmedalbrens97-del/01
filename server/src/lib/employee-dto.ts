/**
 * Output shaping for Employee Records.
 *
 * The HR row carries fields the client must never see (Better Auth's
 * `password`, `banned`, `mustChangePassword`, session/account data, …). These
 * mappers build the response from an explicit allowlist of keys, so sensitive
 * fields cannot leak even if the caller over-selects. Kept pure (plain objects
 * in/out) so the no-leak invariant is unit-tested — see test/employee-dto.test.ts.
 */

// The shapes the service selects from Prisma and feeds these mappers. Only the
// fields below are ever read; anything else on the row is ignored.

// Basic-fields row — what the directory list selects.
export interface DirectoryRow {
  id: string;
  jobTitle: string | null;
  status: string;
  department: { id: string; name: string } | null;
  user: { name: string; role: string; image: string | null };
}

// Full row — adds the detail fields (and email) for single-profile reads.
export interface EmployeeRow extends DirectoryRow {
  phone: string | null;
  hireDate: Date | null;
  contractType: string | null;
  terminatedAt: Date | null;
  terminationType: string | null;
  terminationReason: string | null;
  manager: { id: string; user: { name: string } } | null;
  user: { name: string; email: string; role: string; image: string | null };
  _count: { reports: number };
}

// Basic fields — visible to every authenticated user.
export interface DirectoryEntry {
  id: string;
  name: string;
  role: string;
  jobTitle: string | null;
  status: string;
  department: { id: string; name: string } | null;
  photo: string | null;
}

// Detail fields — only added for self / manager / admin viewers.
export interface EmployeeProfile extends DirectoryEntry {
  // Which fields the requesting viewer may edit (empty = read-only for them).
  // Lets the client render the right edit affordances without re-deriving
  // authz; the server still enforces this on PATCH.
  editableFields: string[];
  email?: string;
  phone?: string | null;
  hireDate?: string | null;
  contractType?: string | null;
  manager?: { id: string; name: string } | null;
  // Offboarding detail — only added for admins (the offboard/reactivate UI).
  // `directReportsCount` drives the "reassign their reports" warning.
  terminatedAt?: string | null;
  terminationType?: string | null;
  terminationReason?: string | null;
  directReportsCount?: number;
}

/** Basic directory row. Never includes contact/job-detail or auth fields. */
export function toDirectoryEntry(row: DirectoryRow): DirectoryEntry {
  return {
    id: row.id,
    name: row.user.name,
    role: row.user.role,
    jobTitle: row.jobTitle,
    status: row.status,
    department: row.department,
    photo: row.user.image,
  };
}

/**
 * Full profile. Always returns the basic fields + `editableFields`; appends the
 * detail fields only when `includeDetail` is true (caller passed
 * canViewEmployeeDetail()), and the offboarding fields only when `includeAdmin`
 * is true (the viewer is an Admin).
 */
export function toEmployeeProfile(
  row: EmployeeRow,
  includeDetail: boolean,
  editableFields: string[],
  includeAdmin = false,
): EmployeeProfile {
  const profile: EmployeeProfile = { ...toDirectoryEntry(row), editableFields };

  if (includeAdmin) {
    profile.terminatedAt = row.terminatedAt
      ? row.terminatedAt.toISOString()
      : null;
    profile.terminationType = row.terminationType;
    profile.terminationReason = row.terminationReason;
    profile.directReportsCount = row._count.reports;
  }

  if (!includeDetail) return profile;

  return {
    ...profile,
    email: row.user.email,
    phone: row.phone,
    // Date-only for an HR hire date; null stays null.
    hireDate: row.hireDate ? row.hireDate.toISOString().slice(0, 10) : null,
    contractType: row.contractType,
    manager: row.manager
      ? { id: row.manager.id, name: row.manager.user.name }
      : null,
  };
}
