import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { fail } from '../utils/response.js';
import { logger } from '../utils/logger.js';

/**
 * Central error-to-response translator. Every thrown/next(err) lands here.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): Response {
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    const message = firstIssue?.message ?? 'Invalid request payload';
    return fail(res, 'VALIDATION_ERROR', message, 400);
  }

  if (err instanceof AppError) {
    if (err.status >= 500) {
      logger.error('[app] handled error', { code: err.code, message: err.message, path: req.path });
    }
    return fail(res, err.code, err.message, err.status);
  }

  // Unknown / unexpected
  const message = err instanceof Error ? err.message : 'Unexpected error';
  logger.error('[app] unhandled error', { message, path: req.path });
  return fail(res, 'INTERNAL_ERROR', 'Something went wrong', 500);
}
