import { logger } from "./logger";

export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = "AppError";
    Object.setPrototypeOf(this, AppError.prototype);
  }

  toJSON(): { code: string; message: string } {
    return { code: this.code, message: this.message };
  }
}

export const Errors = {
  Unauthorized: () => new AppError("UNAUTHORIZED", "Authentication required", 401),
  Forbidden: (message = "Insufficient permissions") =>
    new AppError("FORBIDDEN", message, 403),
  NotFound: (resource = "Resource") =>
    new AppError("NOT_FOUND", `${resource} not found`, 404),
  BadRequest: (message: string) => new AppError("BAD_REQUEST", message, 400),
  ServiceUnavailable: (message = "Service temporarily unavailable") =>
    new AppError("SERVICE_UNAVAILABLE", message, 503),
} as const;

export function handleApiError(error: unknown): { status: number; body: { error: { code: string; message: string } } } {
  if (error instanceof AppError) {
    logger.warn("API error", { code: error.code, message: error.message });
    return { status: error.statusCode, body: { error: error.toJSON() } };
  }
  logger.error("Unhandled error", { error: String(error) });
  return {
    status: 500,
    body: { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } },
  };
}
