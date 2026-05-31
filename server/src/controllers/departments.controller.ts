import type { Request, Response } from 'express';
import { listDepartments } from '../services/departments.service.js';

// GET /api/departments — read-only list for any authenticated user.
export async function listDepartmentsHandler(_req: Request, res: Response) {
  res.json(await listDepartments());
}
