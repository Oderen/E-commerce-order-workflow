import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

import { RequestValidationError } from "../errors/request-validation-error.js";
import type { RequestValidationIssue } from "../types/request-validation-issue.interface.js";

function toIssues(error: {
  issues: { message: string; path: PropertyKey[] }[];
}): RequestValidationIssue[] {
  return error.issues.map((issue) => ({
    message: issue.message,
    field: issue.path.length > 0 ? issue.path.join(".") : undefined,
  }));
}

export function validateBody<T>(schema: ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new RequestValidationError(toIssues(result.error)));
    }
    req.body = result.data;
    next();
  };
}

export function validateQuery<T>(schema: ZodType<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(new RequestValidationError(toIssues(result.error)));
    }
    // Express 5's req.query is a read-only getter, so the parsed/coerced value is stashed on
    // res.locals rather than reassigned onto req.query.
    res.locals.query = result.data;
    next();
  };
}

export function validateParams<T>(schema: ZodType<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      return next(new RequestValidationError(toIssues(result.error)));
    }
    res.locals.params = result.data;
    next();
  };
}
