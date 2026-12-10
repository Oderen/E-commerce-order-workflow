import type { OrderDto } from "../../orders/types/order-dto.type.js";
import type { RenderedEmail } from "../types/rendered-email.type.js";

/**
 * Pure rendering helper — no env/DB/logger imports, same shape as
 * render-order-confirmation-email.ts.
 */
export interface OrderRefundEmailInput {
  recipientEmail: string;
  payload: OrderDto;
}

export function renderOrderRefundEmail(notification: OrderRefundEmailInput): RenderedEmail {
  const { recipientEmail, payload } = notification;

  return {
    to: recipientEmail,
    subject: `Refund processed — ${payload.id}`,
    body: `Your refund for order ${payload.id} has been processed. Refunded amount: ${payload.totals.totalPayableMinor} ${payload.currency} (minor units).`,
  };
}
