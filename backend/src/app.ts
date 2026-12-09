import cors from "cors";
import express from "express";
import { errorHandlerMiddleware } from "./common/middlewares/error-handler.middleware.js";
import { notFoundMiddleware } from "./common/middlewares/not-found.middleware.js";
import { requestLoggerMiddleware } from "./common/middlewares/request-logger.middleware.js";
import { metricsRegistry } from "./common/config/metrics.js";
import { ENV_VARS } from "./common/config/env.js";
import { productsRouter } from "./modules/products/products.routes.js";
import { ordersRouter } from "./modules/orders/orders.routes.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: ENV_VARS.app.corsAllowedOrigins,
      methods: ["GET", "POST"],
      allowedHeaders: ["Content-Type"],
      maxAge: 86400,
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(requestLoggerMiddleware);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/metrics", async (_req, res) => {
    res.set("Content-Type", metricsRegistry.contentType);
    res.send(await metricsRegistry.metrics());
  });

  app.use("/products", productsRouter);
  app.use("/orders", ordersRouter);

  app.use(notFoundMiddleware);
  app.use(errorHandlerMiddleware);

  return app;
}
