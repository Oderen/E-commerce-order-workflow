import type { Customer } from "../../../database/entities/customer.entity.js";
import type { PricedOrder } from "./pricing/price-order.js";
import type { OrderQuoteDto } from "../types/order-quote-dto.type.js";

export function formatToOrderQuoteDto(priced: PricedOrder, customer: Customer): OrderQuoteDto {
  return {
    customer: { email: customer.email, deliveryCountry: customer.deliveryCountry },
    currency: priced.currency,
    vatRateBps: priced.vatRateBps,
    items: priced.lines.map((line) => ({
      productId: line.productId,
      productName: line.productName,
      productCategory: line.productCategory,
      quantity: line.quantity,
      unitPriceNetMinor: line.unitPriceNetMinor,
      lineNetMinor: line.lineNetMinor,
      lineDiscountMinor: line.lineDiscountMinor,
      lineTaxableNetMinor: line.lineTaxableNetMinor,
      lineVatMinor: line.lineVatMinor,
      lineTotalMinor: line.lineTotalMinor,
      discountApplied: line.discountApplied,
    })),
    appliedCoupon: priced.appliedCoupon
      ? {
          code: priced.appliedCoupon.code,
          discountPercentage: priced.appliedCoupon.discountPercentage,
          category: priced.appliedCoupon.category,
        }
      : null,
    totals: {
      subtotalNetMinor: priced.subtotalNetMinor,
      discountTotalMinor: priced.discountTotalMinor,
      taxableNetMinor: priced.taxableNetMinor,
      vatTotalMinor: priced.vatTotalMinor,
      totalPayableMinor: priced.totalPayableMinor,
    },
  };
}
