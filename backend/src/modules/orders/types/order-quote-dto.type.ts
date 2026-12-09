import type { OrderItemDto } from "./order-item-dto.type.js";

export interface OrderQuoteDto {
  customer: { email: string; deliveryCountry: string };
  currency: string;
  vatRateBps: number;
  items: OrderItemDto[];
  appliedCoupon: { code: string; discountPercentage: number; category: string | null } | null;
  totals: {
    subtotalNetMinor: number;
    discountTotalMinor: number;
    taxableNetMinor: number;
    vatTotalMinor: number;
    totalPayableMinor: number;
  };
}
