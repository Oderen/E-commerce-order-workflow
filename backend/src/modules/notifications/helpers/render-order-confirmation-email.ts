import type { OrderDto } from "../../orders/types/order-dto.type.js";
import type { RenderedEmail } from "../types/rendered-email.type.js";

/**
 * Pure rendering helper — no env/DB/logger imports, so it stays unit-testable in isolation like
 * src/modules/orders/helpers/payment-expiry.ts.
 */
export interface OrderConfirmationEmailInput {
  recipientEmail: string;
  payload: OrderDto;
}

export function renderOrderConfirmationEmail(
  notification: OrderConfirmationEmailInput,
): RenderedEmail {
  const { recipientEmail, payload } = notification;

  return {
    to: recipientEmail,
    subject: `Order confirmation — ${payload.id}`,
    body: `Thanks for your order ${payload.id}. Total payable: ${payload.totals.totalPayableMinor} ${payload.currency} (minor units).`,
  };
}
