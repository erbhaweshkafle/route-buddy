import type { NextFunction, Request, Response } from 'express';
import { logger } from '../utils/logger.js';

/**
 * Per-route deprecation marker.
 *
 * Emits the IETF-standard deprecation headers and logs usage so we can see,
 * in production, whether any clients still hit a sunsetted endpoint before
 * we actually remove it.
 *
 * Usage:
 *   import { deprecate } from '../../middleware/deprecation.js';
 *   router.get(
 *     '/old-thing',
 *     deprecate({ sunset: new Date('2026-09-01'), successorPath: '/api/v2/things' }),
 *     controller.oldThing
 *   );
 *
 * References:
 *   RFC 8594 (Sunset), draft-ietf-httpapi-deprecation-header (Deprecation).
 */
export interface DeprecationOptions {
  /** Date at which the endpoint will be removed. Emits `Sunset`. */
  sunset?: Date;
  /** URL or path of the replacement endpoint. Emits `Link; rel="successor-version"`. */
  successorPath?: string;
  /** URL to human-readable deprecation notes. Emits `Link; rel="deprecation"`. */
  infoUrl?: string;
  /** Short machine-readable reason, logged on every call. */
  reason?: string;
}

export function deprecate(opts: DeprecationOptions = {}) {
  return (req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('Deprecation', 'true');
    if (opts.sunset) res.setHeader('Sunset', opts.sunset.toUTCString());

    const links: string[] = [];
    if (opts.successorPath) links.push(`<${opts.successorPath}>; rel="successor-version"`);
    if (opts.infoUrl) links.push(`<${opts.infoUrl}>; rel="deprecation"`);
    if (links.length) res.setHeader('Link', links.join(', '));

    // One log line per request so ops can track residual traffic before sunset.
    logger.warn('[deprecation] endpoint used', {
      path: req.originalUrl,
      method: req.method,
      reason: opts.reason,
      sunset: opts.sunset?.toISOString(),
    });

    next();
  };
}
