/**
 * Operational error carrying an HTTP status + machine-readable code.
 * Thrown by services; translated to an ErrorBody in the error middleware.
 */
export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly isOperational = true;

  constructor(message: string, options: { status?: number; code?: string } = {}) {
    super(message);
    this.name = 'AppError';
    this.status = options.status ?? 500;
    this.code = options.code ?? 'INTERNAL_ERROR';
  }
}
