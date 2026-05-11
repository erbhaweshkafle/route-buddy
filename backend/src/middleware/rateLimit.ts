import rateLimit, { type Options } from 'express-rate-limit';
import { env } from '../config/env.js';

/**
 * Factory for route-specific limiters. Defaults come from env.
 *
 * NOTE: For MVP we use the in-memory store. When we run multiple backend
 * replicas we'll swap in a Redis store (rate-limit-redis) — the API stays
 * identical so swap-in is trivial.
 */
export function makeRateLimiter(overrides: Partial<Options> = {}) {
  return rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      success: false,
      error: 'RATE_LIMITED',
      message: 'Too many requests, please slow down.',
    },
    ...overrides,
  });
}

export const defaultRateLimiter = makeRateLimiter();
