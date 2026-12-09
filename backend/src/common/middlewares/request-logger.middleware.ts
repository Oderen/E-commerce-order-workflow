import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

import type ExtendedExpressRequest from "../../types/extended-express-request.interface.ts";

import { logger } from "../../config/logger.js";
import { httpRequestDurationSeconds, httpRequestsTotal } from "../../config/metrics.js";

function resolveRoute(req: Request): string {
  if (req.route) {
    return `${req.baseUrl}${req.route.path}`;
  }
  return "unmatched";
}

export function requestLoggerMiddleware(req: Request, res: Response, next: NextFunction) {
  const requestId = randomUUID();
  (req as ExtendedExpressRequest).requestId = requestId;
  res.setHeader("x-request-id", requestId);

  const startedAt = performance.now();
  logger.info({
    requestType: "incoming",
    requestId: requestId,
    method: req.method,
    url: req.originalUrl,
  });

  res.on("finish", () => {
    const durationMs = performance.now() - startedAt;
    const logLevel = res.statusCode >= 400 ? "warn" : "info";

    logger[logLevel]({
      requestType: "response",
      requestId,
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: `${durationMs.toFixed(2)} ms`,
    });

    try {
      const labels = {
        method: req.method,
        route: resolveRoute(req),
        status_code: String(res.statusCode),
      };
      httpRequestDurationSeconds.observe(labels, durationMs / 1000);
      httpRequestsTotal.inc(labels);
    } catch (err) {
      logger.error({ requestType: "metrics-error", requestId, error: String(err) });
    }
  });

  next();
}
