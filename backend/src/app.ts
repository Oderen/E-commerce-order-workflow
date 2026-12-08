import express from "express";
import { metricsRegistry } from "./config/metrics.js";
import { requestLoggerMiddleware } from "./middleware/request-logger.middleware.js";

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(requestLoggerMiddleware);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/metrics", async (_req, res) => {
    res.set("Content-Type", metricsRegistry.contentType);
    res.send(await metricsRegistry.metrics());
  });

  return app;
}
