import { ENV_VARS } from "../../../common/config/env.js";
import { logger } from "../../../common/config/logger.js";
import {
  orderExpirySweepDurationSeconds,
  orderExpirySweepRunsTotal,
} from "../../../common/config/metrics.js";
import { scheduler } from "../../scheduler/scheduler.service.js";
import { orderExpiryService } from "../order-expiry.service.js";

/**
 * Registers the order payment-window expiry sweep with the generic scheduler. The scheduler
 * itself stays domain-free (see src/modules/scheduler/scheduler.ts) — this is where the
 * orders-specific metrics/logging for the sweep job live.
 */
export function registerExpireOrdersJob(): void {
  if (!ENV_VARS.orders.expirySweepEnabled) {
    logger.info({ requestType: "order-expiry-sweep-disabled" });
    return;
  }

  scheduler.registerJob({
    name: "order-expiry-sweep",
    intervalMs: ENV_VARS.orders.expirySweepIntervalMs,
    runOnStart: true,
    handler: async () => {
      const endTimer = orderExpirySweepDurationSeconds.startTimer();

      try {
        const { expiredCount, errorCount } = await orderExpiryService.sweep(
          ENV_VARS.orders.expirySweepBatchSize,
        );

        endTimer();
        orderExpirySweepRunsTotal.inc({ result: errorCount > 0 ? "error" : "success" });

        logger.info({
          requestType: "order-expiry-sweep-completed",
          expiredCount,
          errorCount,
        });
      } catch (err) {
        endTimer();
        orderExpirySweepRunsTotal.inc({ result: "error" });

        logger.error({
          requestType: "order-expiry-sweep-failed",
          error: err instanceof Error ? (err.stack ?? err.message) : String(err),
        });
      }
    },
  });
}
