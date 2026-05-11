import type { Response } from 'express';

/**
 * Standard response envelopes. Every controller should return through these
 * helpers to guarantee a consistent shape across all endpoints.
 *
 * Success:
 *   { success: true, data, message }
 * Error:
 *   { success: false, error, message }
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
}

export function ok<T>(res: Response, data: T, message = 'OK', status = 200): Response {
  const body: SuccessBody<T> = { success: true, data, message };
  return res.status(status).json(body);
}

export function fail(res: Response, error: string, message: string, status = 400): Response {
  const body: ErrorBody = { success: false, error, message };
  return res.status(status).json(body);
}
