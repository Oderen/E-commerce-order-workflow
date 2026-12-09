import type { NextFunction, Request, Response } from "express";

import type ExtendedExpressRequest from "../../types/extended-express-request.interface.ts";

import { logger } from "../../config/logger.js";
import { CustomError } from "../errors/custom-error.js";

export function errorHandlerMiddleware(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  const requestId = (req as ExtendedExpressRequest).requestId;

  if (err instanceof CustomError) {
    logger.warn({
      requestType: "handled-error",
      requestId,
      method: req.method,
      url: req.originalUrl,
      code: err.statusCode,
      message: err.message,
    });

    return res.status(err.statusCode).send({
      errors: err.serializeErrors(),
    });
  }

  logger.error({
    requestType: "internal-error",
    requestId,
    method: req.method,
    url: req.originalUrl,
    error: err instanceof Error ? (err.stack ?? err.message) : String(err),
  });

  return res.status(500).send({
    message: "Something went error",
  });
}
