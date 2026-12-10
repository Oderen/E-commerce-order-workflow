import type { Server } from "node:http";

import { logger } from "../config/logger.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

export function registerGracefulShutdown(server: Server, onShutdown: () => Promise<void>): void {
  // Guards against running shutdown twice if SIGTERM/SIGINT both fire (or the same signal fires more than once).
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
      await onShutdown();
      logger.info("shutdown complete");
      process.exit(0);
    } catch (err) {
      logger.error({ requestType: "shutdown-error", error: String(err) });
      process.exit(1);
    }
  }

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}
