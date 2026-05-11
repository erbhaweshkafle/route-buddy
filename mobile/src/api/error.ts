import type { AxiosError } from 'axios';
import { API_ERROR_CODES, ApiError, type ApiErrorCode } from '@route-buddy/contracts';
import { logger } from '../utils/logger.js';

/**
 * Normalizes anything thrown by axios into a typed ApiError.
 * Screens branch on ApiError's code (ApiErrorCode enum), never on raw
 * HTTP status strings or axios internals. This is the single seam between
 * server errors and UI.
 */

interface BackendErrorBody {
  success: false;
  error?: string;
  message?: string;
  details?: unknown;
}

function isBackendError(x: unknown): x is BackendErrorBody {
  return (
    typeof x === 'object' &&
    x !== null &&
    (x as { success?: unknown }).success === false
  );
}

function coerceCode(raw: unknown): ApiErrorCode {
  if (typeof raw === 'string' && raw in API_ERROR_CODES) {
    return raw as ApiErrorCode;
  }
  return API_ERROR_CODES.INTERNAL_ERROR;
}

export function normalizeError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;

  const axiosErr = err as AxiosError<BackendErrorBody>;

  // No response object → network / DNS / timeout.
  if (!axiosErr?.response) {
    const message =
      axiosErr?.code === 'ECONNABORTED'
        ? 'Request timed out. Check your connection.'
        : 'Network error. Check your connection and try again.';
    return new ApiError({
      status: 0,
      code: API_ERROR_CODES.INTERNAL_ERROR,
      message,
    });
  }

  const { status, data } = axiosErr.response;

  if (isBackendError(data)) {
    return new ApiError({
      status,
      code: coerceCode(data.error),
      message: data.message ?? 'Request failed',
      details: data.details,
    });
  }

  // Backend responded with a non-envelope 5xx (nginx, load balancer, etc.)
  return new ApiError({
    status,
    code: status >= 500 ? API_ERROR_CODES.INTERNAL_ERROR : API_ERROR_CODES.BAD_REQUEST,
    message: `Request failed (${status})`,
  });
}

export function logApiFailure(scope: string, err: unknown): ApiError {
  const norm = normalizeError(err);
  logger.warn('api', `${scope} failed: ${norm.code} ${norm.message}`, {
    status: norm.status,
  });
  return norm;
}
