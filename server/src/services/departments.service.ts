import { prisma } from '../lib/prisma.js';

export interface DepartmentOption {
  id: string;
  name: string;
}

/** All departments, for the directory filter and the edit-form select. Read-only
 *  in this phase — department CRUD lands later. */
export function listDepartments(): Promise<DepartmentOption[]> {
  return prisma.department.findMany({
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
}
