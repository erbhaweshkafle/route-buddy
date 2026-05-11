import type { Response } from 'express';

/**
 * Standard response envelopes.
 *
 * Success:
 *   { success: true, data, message }
 * Error:
 *   { success: false, error, message, details? }
 *
 * Controllers should only return via ok() / fail() (or let errors bubble
 * to the error middleware). This guarantees a uniform shape.
 */

export interface SuccessBody<T> {
  success: true;
  data: T;
  message: string;
}

export interface ErrorBody {
  success: false;
  error: string;
  message: string;
  details?: unknown;
}

export function ok<T>(res: Response, data: T, message = 'OK', status = 200): Response {
  const body: SuccessBody<T> = { success: true, data, message };
  return res.status(status).json(body);
}

export function fail(
  res: Response,
  error: string,
  message: string,
  status = 400,
  details?: unknown
): Response {
  const body: ErrorBody = { success: false, error, message };
  if (details !== undefined) body.details = details;
  return res.status(status).json(body);
}
