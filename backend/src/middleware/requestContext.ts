import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

/**
 * Per-request context accessible anywhere downstream (services, repositories,
 * logger) without passing it through every function signature.
 */
export interface RequestContext {
  requestId: string;
  userId?: string;
  ip?: string;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();

export function currentContext(): RequestContext | undefined {
  return requestContext.getStore();
}

export function currentRequestId(): string | undefined {
  return requestContext.getStore()?.requestId;
}

/**
 * Express middleware that:
 *  - reuses an incoming X-Request-ID / X-Correlation-ID if present (for
 *    tracing through Nginx / upstream gateways)
 *  - otherwise generates a new UUID
 *  - echoes it back in both X-Request-ID and X-Correlation-ID response headers
 *  - stores it in ALS for the lifetime of the request
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming =
    req.header('x-request-id') ?? req.header('x-correlation-id') ?? undefined;
  const requestId = incoming && incoming.length <= 128 ? incoming : randomUUID();
  res.setHeader('X-Request-ID', requestId);
  res.setHeader('X-Correlation-ID', requestId);

  const ctx: RequestContext = { requestId };
  if (req.ip) ctx.ip = req.ip;
  requestContext.run(ctx, () => next());
}
