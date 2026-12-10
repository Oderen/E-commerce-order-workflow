import { EmailNotificationType } from "../../../common/types/enums.js";
import type { OrderDto } from "../../orders/types/order-dto.type.js";
import type { RenderedEmail } from "../types/rendered-email.type.js";
import { renderOrderConfirmationEmail } from "./render-order-confirmation-email.js";
import { renderOrderRefundEmail } from "./render-order-refund-email.js";

export interface EmailNotificationInput {
  type: EmailNotificationType;
  recipientEmail: string;
  payload: OrderDto;
}

/**
 * Dispatches a notification to its renderer based on type. Pure — no DB/Express/logger imports.
 */
export function renderEmail(notification: EmailNotificationInput): RenderedEmail {
  switch (notification.type) {
    case EmailNotificationType.ORDER_CONFIRMATION:
      return renderOrderConfirmationEmail(notification);
    case EmailNotificationType.ORDER_REFUND:
      return renderOrderRefundEmail(notification);
    default: {
      const _exhaustive: never = notification.type;
      throw new Error(`Unhandled EmailNotificationType: ${_exhaustive}`);
    }
  }
}
