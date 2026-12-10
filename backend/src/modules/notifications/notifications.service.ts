import { randomUUID } from "node:crypto";
import type { EntityManager } from "typeorm";

import { emailNotificationsEnqueuedTotal } from "../../common/config/metrics.js";
import { EmailNotificationType } from "../../common/types/enums.js";
import { EmailNotification } from "../../database/entities/email-notification.entity.js";
import type { EnqueueOrderConfirmationInput } from "./types/enqueue-order-confirmation-input.type.js";

export class EmailNotificationService {
  async enqueueOrderConfirmation(
    manager: EntityManager,
    input: EnqueueOrderConfirmationInput,
  ): Promise<EmailNotification> {
    const notification = new EmailNotification();
    notification.id = randomUUID();
    notification.type = EmailNotificationType.ORDER_CONFIRMATION;
    notification.order = input.order;
    notification.orderId = input.order.id;
    notification.recipientEmail = input.recipientEmail;
    notification.payload = input.payload;
    notification.nextAttemptAt = new Date();

    const savedNotification = await manager.save(notification);

    emailNotificationsEnqueuedTotal.inc({ type: EmailNotificationType.ORDER_CONFIRMATION });

    return savedNotification;
  }
}

export const emailNotificationService = new EmailNotificationService();
