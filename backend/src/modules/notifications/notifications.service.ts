import { randomUUID } from "node:crypto";
import type { EntityManager } from "typeorm";

import { emailNotificationsEnqueuedTotal } from "../../common/config/metrics.js";
import { EmailNotificationType } from "../../common/types/enums.js";
import { EmailNotification } from "../../database/entities/email-notification.entity.js";
import type { EnqueueEmailNotificationInput } from "./types/enqueue-email-notification-input.type.js";

export class EmailNotificationService {
  async enqueueOrderConfirmation(
    manager: EntityManager,
    input: EnqueueEmailNotificationInput,
  ): Promise<EmailNotification> {
    return this.enqueue(manager, EmailNotificationType.ORDER_CONFIRMATION, input);
  }

  async enqueueOrderRefundNotification(
    manager: EntityManager,
    input: EnqueueEmailNotificationInput,
  ): Promise<EmailNotification> {
    return this.enqueue(manager, EmailNotificationType.ORDER_REFUND, input);
  }

  private async enqueue(
    manager: EntityManager,
    type: EmailNotificationType,
    input: EnqueueEmailNotificationInput,
  ): Promise<EmailNotification> {
    const notification = new EmailNotification();
    notification.id = randomUUID();
    notification.type = type;
    notification.order = input.order;
    notification.orderId = input.order.id;
    notification.recipientEmail = input.recipientEmail;
    notification.payload = input.payload;
    notification.nextAttemptAt = new Date();

    const savedNotification = await manager.save(notification);

    emailNotificationsEnqueuedTotal.inc({ type });

    return savedNotification;
  }
}

export const emailNotificationService = new EmailNotificationService();
