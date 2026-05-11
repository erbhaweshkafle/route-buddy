import type { NextFunction, Request, Response } from 'express';
import { logger } from '../utils/logger.js';

/**
 * Structured request logger. Replaces the dev/prod morgan lines with a
 * single JSON-friendly log entry per request that carries method, path,
 * status, duration, and (thanks to the ALS-backed logger) the requestId
 * and userId. Safe for both dev and prod — the logger picks the right
 * format.
 *
 * We skip /health to keep log volume low; orchestrators poll it constantly.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  if (req.path === '/api/v1/health') return next();
  const startNs = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
    const payload = {
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
      contentLength: res.get('content-length') ?? '-',
    };
    if (res.statusCode >= 500) logger.error('[http] request', payload);
    else if (res.statusCode >= 400) logger.warn('[http] request', payload);
    else logger.info('[http] request', payload);
  });

  next();
}
