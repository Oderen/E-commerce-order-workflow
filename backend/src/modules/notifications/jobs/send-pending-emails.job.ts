import { ENV_VARS } from "../../../common/config/env.js";
import { logger } from "../../../common/config/logger.js";
import { emailSendDurationSeconds, emailSendRunsTotal } from "../../../common/config/metrics.js";
import { scheduler } from "../../scheduler/scheduler.service.js";
import { emailService } from "../email.service.js";

/**
 * Registers the send-pending-emails job with the generic scheduler. The scheduler itself stays
 * domain-free (see src/modules/scheduler/scheduler.service.ts) — this is where the
 * notifications-specific metrics/logging for this job live, mirroring registerExpireOrdersJob in
 * src/modules/orders/jobs/expire-orders.job.ts.
 */
export function registerSendPendingEmailsJob(): void {
  if (!ENV_VARS.email.sendEnabled) {
    logger.info({ requestType: "email-send-disabled" });
    return;
  }

  scheduler.registerJob({
    name: "send-pending-emails",
    intervalMs: ENV_VARS.email.sendIntervalMs,
    runOnStart: true,
    handler: async () => {
      const endTimer = emailSendDurationSeconds.startTimer();

      try {
        const { sentCount, retryScheduledCount, deadLetteredCount, errorCount } =
          await emailService.sendPendingEmails(ENV_VARS.email.sendBatchSize);

        endTimer();
        emailSendRunsTotal.inc({ result: errorCount > 0 ? "error" : "success" });

        logger.info({
          requestType: "email-send-completed",
          sentCount,
          retryScheduledCount,
          deadLetteredCount,
          errorCount,
        });
      } catch (err) {
        endTimer();
        emailSendRunsTotal.inc({ result: "error" });

        logger.error({
          requestType: "email-send-failed",
          error: err instanceof Error ? (err.stack ?? err.message) : String(err),
        });
      }
    },
  });
}
