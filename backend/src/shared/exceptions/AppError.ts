/**
 * Operational error carrying an HTTP status + machine-readable code.
 * Thrown by services; translated to an ErrorBody in the error middleware.
 */
export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly isOperational = true;
  public readonly details?: unknown;

  constructor(
    message: string,
    options: { status?: number; code?: string; details?: unknown } = {}
  ) {
    super(message);
    this.name = 'AppError';
    this.status = options.status ?? 500;
    this.code = options.code ?? 'INTERNAL_ERROR';
    if (options.details !== undefined) this.details = options.details;
  }
}

// ─── Typed subclasses — terse, meaningful, and consistent ───────

export class BadRequestError extends AppError {
  constructor(message = 'Bad request', details?: unknown) {
    super(message, { status: 400, code: 'BAD_REQUEST', details });
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Invalid payload', details?: unknown) {
    super(message, { status: 400, code: 'VALIDATION_ERROR', details });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, { status: 401, code: 'UNAUTHORIZED' });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, { status: 403, code: 'FORBIDDEN' });
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, { status: 404, code: 'NOT_FOUND' });
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflict', details?: unknown) {
    super(message, { status: 409, code: 'CONFLICT', details });
  }
}

export class QuotaExceededError extends AppError {
  constructor(message = 'Daily quota exceeded', details?: unknown) {
    super(message, { status: 402, code: 'QUOTA_EXCEEDED', details });
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message = 'Too many requests') {
    super(message, { status: 429, code: 'RATE_LIMITED' });
  }
}

export class ExternalServiceError extends AppError {
  constructor(service: string, message = 'Upstream service failed') {
    super(`${service}: ${message}`, { status: 502, code: 'EXTERNAL_SERVICE_ERROR' });
  }
}
