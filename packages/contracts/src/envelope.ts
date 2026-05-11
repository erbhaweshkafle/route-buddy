import { z } from 'zod';

/**
 * Every successful response MUST have this shape:
 *   { success: true, data: <T>, message: string }
 *
 * Every failure MUST have this shape:
 *   { success: false, error: <code>, message: string, details?: unknown }
 *
 * The backend enforces this; the client normalizers enforce it on the way in.
 */

export interface SuccessEnvelope<T> {
  success: true;
  data: T;
  message: string;
}

export interface ErrorEnvelope {
  success: false;
  error: string;
  message: string;
  details?: unknown;
}

export type ApiEnvelope<T> = SuccessEnvelope<T> | ErrorEnvelope;

export const PaginationMetaSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  hasMore: z.boolean(),
});

export type PaginationMeta = z.infer<typeof PaginationMetaSchema>;

export function isSuccess<T>(env: ApiEnvelope<T>): env is SuccessEnvelope<T> {
  return env.success === true;
}
