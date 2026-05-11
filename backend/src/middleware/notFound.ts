import type { Request, Response } from 'express';
import { fail } from '../utils/response.js';

export function notFound(req: Request, res: Response): Response {
  return fail(res, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`, 404);
}
