import type { Order } from "../../../database/entities/order.entity.js";
import type { OrderSummaryDto } from "../types/order-summary-dto.type.js";

export function formatToOrderSummaryDto(order: Order & { itemCount: number }): OrderSummaryDto {
  return {
    id: order.id,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentExpiresAt: order.paymentExpiresAt,
    currency: order.currency,
    totalPayableMinor: order.totalPayableMinor,
    itemCount: order.itemCount,
    createdAt: order.createdAt,
  };
}
