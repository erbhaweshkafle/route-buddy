import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../shared/exceptions/AppError.js';
import { fail } from '../utils/response.js';
import { logger } from '../utils/logger.js';
import { currentRequestId } from './requestContext.js';

/**
 * Central error-to-response translator.
 * Every thrown/next(err) lands here and produces the canonical error envelope.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): Response {
  // Zod validation: surface the first field error in `message`, full map in `details`.
  if (err instanceof ZodError) {
    const flat = err.flatten();
    const firstIssue = err.issues[0];
    const message = firstIssue?.message ?? 'Invalid request payload';
    return fail(res, 'VALIDATION_ERROR', message, 400, {
      fields: flat.fieldErrors,
      formErrors: flat.formErrors,
    });
  }

  if (err instanceof AppError) {
    if (err.status >= 500) {
      logger.error('[app] handled error', {
        code: err.code,
        message: err.message,
        path: req.path,
      });
    }
    return fail(res, err.code, err.message, err.status, err.details);
  }

  const message = err instanceof Error ? err.message : 'Unexpected error';
  logger.error('[app] unhandled error', {
    message,
    path: req.path,
    requestId: currentRequestId(),
    stack: err instanceof Error ? err.stack : undefined,
  });
  return fail(res, 'INTERNAL_ERROR', 'Something went wrong', 500);
}
