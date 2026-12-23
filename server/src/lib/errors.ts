export type ErrorDetails = Record<string, unknown> | undefined;

/**
 * Application error with an HTTP status and a stable machine-readable code.
 * The central error handler turns it into the standard JSON error envelope.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: ErrorDetails,
  ) {
    super(message);
    this.name = "AppError";
  }
}
