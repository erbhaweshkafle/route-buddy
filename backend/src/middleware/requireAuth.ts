import type { NextFunction, Request, Response } from 'express';
import { tokenService } from '../modules/auth/services/token.service.js';
import {
  ForbiddenError,
  UnauthorizedError,
} from '../shared/exceptions/AppError.js';
import type { AuthPrincipal, UserRole } from '../shared/types/domain.js';
import { currentContext } from './requestContext.js';

/**
 * Attaches req.auth: AuthPrincipal when a valid Bearer token is present.
 * Throws UnauthorizedError otherwise.
 */

export interface AuthedRequest extends Request {
  auth?: AuthPrincipal;
}

export function requireAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const header = req.header('authorization');
  if (!header || !header.toLowerCase().startsWith('bearer ')) {
    return next(new UnauthorizedError());
  }
  const token = header.slice(7).trim();
  if (!token) return next(new UnauthorizedError());

  try {
    const payload = tokenService.verifyAccessToken(token);
    req.auth = {
      userId: payload.sub,
      role: payload.role,
      plan: payload.plan,
      sessionId: payload.sid,
    };
    // Enrich the ALS context for downstream logs.
    const ctx = currentContext();
    if (ctx) ctx.userId = payload.sub;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, _res: Response, next: NextFunction): void => {
    if (!req.auth) return next(new UnauthorizedError());
    if (!roles.includes(req.auth.role)) return next(new ForbiddenError());
    next();
  };
}
