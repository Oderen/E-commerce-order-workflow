import "reflect-metadata";
import type { Server } from "node:http";

import { createApp } from "./app.js";
import { ENV_VARS } from "./common/config/env.js";
import { logger } from "./common/config/logger.js";
import { registerGracefulShutdown } from "./common/utils/graceful-shutdown.js";
import { scheduler } from "./modules/scheduler/scheduler.service.js";
import { AppDataSource } from "./database/data-source.js";
import { registerExpireOrdersJob } from "./modules/orders/jobs/expire-orders.job.js";
import { registerSendPendingEmailsJob } from "./modules/notifications/jobs/send-pending-emails.job.js";

export async function startServer(): Promise<void> {
  await AppDataSource.initialize();
  logger.info("Database connection initialised");

  registerExpireOrdersJob();
  registerSendPendingEmailsJob();
  scheduler.start();

  const app = createApp();
  const server: Server = app.listen(ENV_VARS.app.port, () => {
    logger.info(`Server is listening on http://localhost:${ENV_VARS.app.port}`);
  });

  registerGracefulShutdown(server, async () => {
    scheduler.stop();
    await AppDataSource.destroy();
  });

  process.on("uncaughtException", (err) => {
    logger.error({ requestType: "uncaught-exception", error: err.stack ?? err.message });
    process.exit(1);
  });
  process.on("unhandledRejection", (reason) => {
    logger.error({ requestType: "unhandled-rejection", error: String(reason) });
    process.exit(1);
  });
}
