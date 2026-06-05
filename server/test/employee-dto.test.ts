import { describe, it, expect } from 'vitest';
import {
  toDirectoryEntry,
  toEmployeeProfile,
  type EmployeeRow,
} from '../src/lib/employee-dto';

// A row carrying extra/sensitive fields the mappers must ignore. Mirrors the
// reality that the Employee/User rows hold auth data (password, banned, …) that
// must never reach the client.
const row = {
  id: 'emp_1',
  phone: '+1 555 0100',
  jobTitle: 'Engineer',
  hireDate: new Date('2024-03-15T00:00:00.000Z'),
  contractType: 'full_time',
  status: 'terminated',
  terminatedAt: new Date('2025-01-10T09:00:00.000Z'),
  terminationType: 'resignation',
  terminationReason: 'Moving on.',
  department: { id: 'dep_1', name: 'Engineering' },
  manager: { id: 'emp_2', userId: 'usr_2', user: { name: 'Boss Person' } },
  user: {
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    role: 'employee',
    image: 'https://cdn.example.com/ada.png',
    // Fields that must never be serialized:
    password: 'hashed-secret',
    banned: true,
    banReason: 'n/a',
    mustChangePassword: true,
    emailVerified: false,
  },
  _count: { reports: 3 },
} as unknown as EmployeeRow;

const SENSITIVE_KEYS = [
  'password',
  'banned',
  'banReason',
  'mustChangePassword',
  'emailVerified',
  'userId',
];

describe('toDirectoryEntry', () => {
  it('exposes only basic fields', () => {
    const entry = toDirectoryEntry(row);
    expect(Object.keys(entry).sort()).toEqual(
      ['department', 'id', 'jobTitle', 'name', 'photo', 'role', 'status'].sort(),
    );
    expect(entry).toMatchObject({
      id: 'emp_1',
      name: 'Ada Lovelace',
      role: 'employee',
      jobTitle: 'Engineer',
      status: 'terminated',
      photo: 'https://cdn.example.com/ada.png',
    });
  });

  it('omits contact/job-detail and any sensitive field', () => {
    const keys = Object.keys(toDirectoryEntry(row));
    for (const key of [
      'email',
      'phone',
      'hireDate',
      'contractType',
      'manager',
      ...SENSITIVE_KEYS,
    ]) {
      expect(keys).not.toContain(key);
    }
  });
});

describe('toEmployeeProfile', () => {
  it('returns only basic fields (+ editableFields) when detail is not permitted', () => {
    const keys = Object.keys(toEmployeeProfile(row, false, []));
    for (const key of ['email', 'phone', 'hireDate', 'contractType', 'manager']) {
      expect(keys).not.toContain(key);
    }
  });

  it('echoes the editableFields it was given', () => {
    expect(toEmployeeProfile(row, false, []).editableFields).toEqual([]);
    expect(
      toEmployeeProfile(row, true, ['name', 'phone', 'image']).editableFields,
    ).toEqual(['name', 'phone', 'image']);
  });

  it('adds detail fields when permitted, formatting hireDate as a date string', () => {
    const profile = toEmployeeProfile(row, true, []);
    expect(profile.email).toBe('ada@example.com');
    expect(profile.phone).toBe('+1 555 0100');
    expect(profile.hireDate).toBe('2024-03-15');
    expect(profile.contractType).toBe('full_time');
    expect(profile.manager).toEqual({ id: 'emp_2', name: 'Boss Person' });
  });

  it('never serializes a sensitive field, even with detail', () => {
    const keys = Object.keys(toEmployeeProfile(row, true, []));
    for (const key of SENSITIVE_KEYS) {
      expect(keys).not.toContain(key);
    }
  });

  it('hides offboarding detail from non-admin viewers', () => {
    const keys = Object.keys(toEmployeeProfile(row, true, []));
    for (const key of [
      'terminatedAt',
      'terminationType',
      'terminationReason',
      'directReportsCount',
    ]) {
      expect(keys).not.toContain(key);
    }
  });

  it('adds offboarding detail + reports count for an admin viewer', () => {
    const profile = toEmployeeProfile(row, true, [], true);
    expect(profile.terminatedAt).toBe('2025-01-10T09:00:00.000Z');
    expect(profile.terminationType).toBe('resignation');
    expect(profile.terminationReason).toBe('Moving on.');
    expect(profile.directReportsCount).toBe(3);
  });
});
