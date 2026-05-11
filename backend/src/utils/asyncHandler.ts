import type { NextFunction, Request, Response } from 'express';

/**
 * Wraps async route handlers so thrown errors flow into Express's error
 * middleware instead of producing unhandled promise rejections.
 */
type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

export const asyncHandler =
  (fn: AsyncHandler) =>
  (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
