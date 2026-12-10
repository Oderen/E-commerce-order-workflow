import { AppDataSource } from "../../database/data-source.js";
import { ENV_VARS } from "../../common/config/env.js";
import { logger } from "../../common/config/logger.js";
import { emailSendAttemptsTotal } from "../../common/config/metrics.js";
import { EmailNotificationStatus } from "../../common/types/enums.js";
import { EmailNotification } from "../../database/entities/email-notification.entity.js";
import type { OrderDto } from "../orders/types/order-dto.type.js";
import { emailTransport } from "./email-transport.js";
import { computeNextAttemptAt, isMaxAttemptReach } from "./helpers/retry-backoff.js";
import { renderOrderConfirmationEmail } from "./helpers/render-order-confirmation-email.js";
import { emailNotificationComplexQueryRepository } from "./notifications.repository.js";
import type { SendPendingEmailsResult } from "./types/send-pending-emails-result.type.js";

const MAX_LAST_ERROR_LENGTH = 2000;

type SendOutcome = "sent" | "retry_scheduled" | "dead_lettered";

export class EmailService {
  async sendPendingEmails(limit: number): Promise<SendPendingEmailsResult> {
    let sentCount = 0;
    let retryScheduledCount = 0;
    let deadLetteredCount = 0;
    let errorCount = 0;

    for (let i = 0; i < limit; i++) {
      try {
        const claimedNotification = await this.claimNextPendingEmail();

        if (!claimedNotification) {
          break;
        }

        const outcome = await this.sendAndRecordOutcome(claimedNotification);

        emailSendAttemptsTotal.inc({ type: claimedNotification.type, result: outcome });

        if (outcome === "sent") {
          sentCount++;
        } else if (outcome === "retry_scheduled") {
          retryScheduledCount++;
        } else {
          deadLetteredCount++;
        }
      } catch (err) {
        errorCount++;
        logger.error({
          requestType: "email-send-error",
          error: err instanceof Error ? (err.stack ?? err.message) : String(err),
        });
      }
    }

    return { sentCount, retryScheduledCount, deadLetteredCount, errorCount };
  }

  private async claimNextPendingEmail(): Promise<EmailNotification | null> {
    return AppDataSource.transaction(async (manager) => {
      const notificationId =
        await emailNotificationComplexQueryRepository.claimNextPendingEmailId(manager);

      if (!notificationId) {
        return null;
      }

      const notification = await manager.getRepository(EmailNotification).findOne({
        where: { id: notificationId },
        lock: { mode: "pessimistic_write" },
      });

      if (!notification) {
        return null;
      }

      const now = new Date();
      notification.attemptCount += 1;
      notification.lastAttemptAt = now;
      notification.nextAttemptAt = computeNextAttemptAt(
        now,
        notification.attemptCount,
        ENV_VARS.email.outboxRetryBaseDelayMs,
      );

      return manager.save(notification);
    });
  }

  private async sendAndRecordOutcome(claimedNotification: EmailNotification): Promise<SendOutcome> {
    let deliveryErrorMessage: string | null = null;

    try {
      await emailTransport.send(
        renderOrderConfirmationEmail({
          recipientEmail: claimedNotification.recipientEmail,
          payload: claimedNotification.payload as OrderDto,
        }),
      );
    } catch (err) {
      deliveryErrorMessage = (
        err instanceof Error ? (err.stack ?? err.message) : String(err)
      ).slice(0, MAX_LAST_ERROR_LENGTH);
    }

    return AppDataSource.transaction(async (manager) => {
      const notification = await manager.getRepository(EmailNotification).findOne({
        where: { id: claimedNotification.id },
      });

      if (!notification) {
        return deliveryErrorMessage ? "retry_scheduled" : "sent";
      }

      if (!deliveryErrorMessage) {
        notification.status = EmailNotificationStatus.SENT;
        notification.sentAt = new Date();
        notification.lastError = null;
        await manager.save(notification);
        return "sent";
      }

      notification.lastError = deliveryErrorMessage;

      if (isMaxAttemptReach(notification.attemptCount, ENV_VARS.email.outboxMaxAttempts)) {
        notification.status = EmailNotificationStatus.FAILED;
        await manager.save(notification);
        return "dead_lettered";
      }

      await manager.save(notification);
      return "retry_scheduled";
    });
  }
}

export const emailService = new EmailService();
