import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodTypeAny } from "zod";
import { AppError } from "../lib/errors";

function validationError(error: import("zod").ZodError): AppError {
  const flattened = error.flatten();
  return new AppError(400, "VALIDATION_ERROR", "Please check the highlighted fields.", {
    fieldErrors: flattened.fieldErrors,
    formErrors: flattened.formErrors,
  });
}

/** Validates and replaces the JSON body. */
export function validateBody(schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(validationError(result.error));
      return;
    }
    req.body = result.data;
    next();
  };
}

/** Validates query parameters. Express 5 keeps req.query read-only, so the parsed value is stored separately. */
export function validateQuery(schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      next(validationError(result.error));
      return;
    }
    req.validatedQuery = result.data;
    next();
  };
}

/** Validates route parameters. */
export function validateParams(schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      next(validationError(result.error));
      return;
    }
    req.validatedParams = result.data;
    next();
  };
}
