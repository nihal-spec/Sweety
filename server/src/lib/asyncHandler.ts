import type { NextFunction, Request, RequestHandler, Response } from "express";

/**
 * Forwards rejected promises from async express handlers to the central
 * error middleware.
 */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
