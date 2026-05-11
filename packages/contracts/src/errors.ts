/**
 * Machine-readable error codes returned in the `error` field of ErrorEnvelope.
 * Both backend and clients MUST use this enum — no ad-hoc string codes.
 */
export const API_ERROR_CODES = {
  BAD_REQUEST: 'BAD_REQUEST',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
  RATE_LIMITED: 'RATE_LIMITED',
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];

/**
 * Client-side representation of a failed API call.
 * Normalized by the mobile/admin API adapter so screens never see raw axios
 * errors or backend envelope shapes.
 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode;
  public readonly details?: unknown;

  constructor(options: {
    status: number;
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  }) {
    super(options.message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    if (options.details !== undefined) this.details = options.details;
  }

  isUnauthorized(): boolean {
    return this.code === API_ERROR_CODES.UNAUTHORIZED;
  }
  isNetworkError(): boolean {
    return this.status === 0;
  }
  isQuota(): boolean {
    return this.code === API_ERROR_CODES.QUOTA_EXCEEDED;
  }
}
