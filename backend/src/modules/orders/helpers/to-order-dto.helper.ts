import type { Order } from "../../../database/entities/order.entity.js";
import type { OrderItem } from "../../../database/entities/order-item.entity.js";
import type { OrderDto } from "../types/order-dto.type.js";
import type { OrderItemDto } from "../types/order-item-dto.type.js";

export function formatToOrderDto(order: Order): OrderDto {
  // appliedCouponCode is the "a coupon was applied" discriminator — never branch on category.
  const appliedCoupon = order.appliedCouponCode
    ? {
        code: order.appliedCouponCode,
        discountPercentage: order.appliedCouponDiscountPercentage as number,
        category: order.appliedCouponCategory,
      }
    : null;

  return {
    id: order.id,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentExpiresAt: order.paymentExpiresAt,
    refundedAt: order.refundedAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    customer: { email: order.customerEmail, deliveryCountry: order.deliveryCountry },
    currency: order.currency,
    vatRateBps: order.vatRateBps,
    // Ordered by creation order — see orders.service.ts's getOrderById, which relies on
    // OrderItem rows being returned in insertion order (no separate sequence column exists on
    // the entity per the design).
    items: order.items.map((item) => formatToOrderItemDto(item)),
    appliedCoupon,
    totals: {
      subtotalNetMinor: order.subtotalNetMinor,
      discountTotalMinor: order.discountTotalMinor,
      taxableNetMinor: order.taxableNetMinor,
      vatTotalMinor: order.vatTotalMinor,
      totalPayableMinor: order.totalPayableMinor,
    },
  };
}

function formatToOrderItemDto(item: OrderItem): OrderItemDto {
  const discountApplied = item.lineDiscountMinor > 0;

  return {
    productId: item.productId,
    productName: item.productName,
    productCategory: item.productCategory,
    quantity: item.quantity,
    unitPriceNetMinor: item.unitPriceNetMinor,
    lineNetMinor: item.lineNetMinor,
    lineDiscountMinor: item.lineDiscountMinor,
    lineTaxableNetMinor: item.lineTaxableNetMinor,
    lineVatMinor: item.lineVatMinor,
    lineTotalMinor: item.lineTotalMinor,
    discountApplied,
  };
}
