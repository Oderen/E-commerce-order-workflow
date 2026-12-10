import "reflect-metadata";
import type { Server } from "node:http";

import { createApp } from "./app.js";
import { ENV_VARS } from "./common/config/env.js";
import { logger } from "./common/config/logger.js";
import { scheduler } from "./modules/scheduler/scheduler.service.js";
import { AppDataSource } from "./database/data-source.js";
import { registerExpireOrdersJob } from "./modules/orders/jobs/expire-orders.job.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

export async function startServer(): Promise<void> {
  await AppDataSource.initialize();
  logger.info("Database connection initialised");

  registerExpireOrdersJob();
  scheduler.start();

  const app = createApp();
  const server: Server = app.listen(ENV_VARS.app.port, () => {
    logger.info(`Server is listening on http://localhost:${ENV_VARS.app.port}`);
  });

  let isShuttingDown = false;

  async function shutdown(signal: string): Promise<void> {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;

    logger.info(`received ${signal}, shutting down gracefully`);

    const forceExitTimer = setTimeout(() => {
      logger.error("graceful shutdown timed out, forcing exit");
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExitTimer.unref();

    try {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      scheduler.stop();
      await AppDataSource.destroy();
      logger.info("shutdown complete");
      process.exit(0);
    } catch (err) {
      logger.error({ requestType: "shutdown-error", error: String(err) });
      process.exit(1);
    }
  }

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("uncaughtException", (err) => {
    logger.error({ requestType: "uncaught-exception", error: err.stack ?? err.message });
    process.exit(1);
  });
  process.on("unhandledRejection", (reason) => {
    logger.error({ requestType: "unhandled-rejection", error: String(reason) });
    process.exit(1);
  });
}
