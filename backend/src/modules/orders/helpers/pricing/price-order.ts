import { DeliveryCountry, OrderCurrency, ProductCategory } from "../../../../common/types/enums.js";
import { applyPercentage } from "./apply-percentage.js";
import { applyRateBps } from "./apply-rate-bps.js";
import { getVatRateBps } from "./vat-rates.js";

export interface PricingLineInput {
  productId: string;
  productName: string;
  productCategory: ProductCategory | null;
  unitPriceNetMinor: number;
  quantity: number;
}

export interface PricingCoupon {
  couponId: number;
  code: string;
  discountPercentage: number;
  category: ProductCategory | null;
}

export interface PriceOrderInput {
  currency: OrderCurrency;
  deliveryCountry: DeliveryCountry;
  lines: PricingLineInput[];
  coupon: PricingCoupon | null;
}

export interface PricedLine extends PricingLineInput {
  currency: OrderCurrency;
  lineNetMinor: number;
  lineDiscountMinor: number;
  lineTaxableNetMinor: number;
  lineVatMinor: number;
  lineTotalMinor: number;
  discountApplied: boolean;
}

export interface PricedOrder {
  currency: OrderCurrency;
  deliveryCountry: DeliveryCountry;
  vatRateBps: number;
  lines: PricedLine[];
  subtotalNetMinor: number;
  discountTotalMinor: number;
  taxableNetMinor: number;
  vatTotalMinor: number;
  totalPayableMinor: number;
  appliedCoupon: PricingCoupon | null;
}

export function priceOrder(input: PriceOrderInput): PricedOrder {
  const { currency, deliveryCountry, lines, coupon } = input;
  const vatRateBps = getVatRateBps(deliveryCountry);

  const pricedLines: PricedLine[] = lines.map((line) => {
    const lineNetMinor = line.unitPriceNetMinor * line.quantity;
    const discountApplied =
      coupon !== null && (coupon.category === null || coupon.category === line.productCategory);
    const lineDiscountMinor = discountApplied
      ? applyPercentage(lineNetMinor, coupon.discountPercentage)
      : 0;
    const lineTaxableNetMinor = lineNetMinor - lineDiscountMinor;
    const lineVatMinor = applyRateBps(lineTaxableNetMinor, vatRateBps);
    const lineTotalMinor = lineTaxableNetMinor + lineVatMinor;

    return {
      ...line,
      currency,
      lineNetMinor,
      lineDiscountMinor,
      lineTaxableNetMinor,
      lineVatMinor,
      lineTotalMinor,
      discountApplied,
    };
  });

  const subtotalNetMinor = pricedLines.reduce((sum, line) => sum + line.lineNetMinor, 0);
  const discountTotalMinor = pricedLines.reduce((sum, line) => sum + line.lineDiscountMinor, 0);
  const taxableNetMinor = pricedLines.reduce((sum, line) => sum + line.lineTaxableNetMinor, 0);
  const vatTotalMinor = pricedLines.reduce((sum, line) => sum + line.lineVatMinor, 0);
  const totalPayableMinor = pricedLines.reduce((sum, line) => sum + line.lineTotalMinor, 0);

  if (taxableNetMinor !== subtotalNetMinor - discountTotalMinor) {
    throw new Error(
      "priceOrder invariant violated: taxableNetMinor !== subtotalNetMinor - discountTotalMinor",
    );
  }

  if (totalPayableMinor !== taxableNetMinor + vatTotalMinor) {
    throw new Error(
      "priceOrder invariant violated: totalPayableMinor !== taxableNetMinor + vatTotalMinor",
    );
  }

  return {
    currency,
    deliveryCountry,
    vatRateBps,
    lines: pricedLines,
    subtotalNetMinor,
    discountTotalMinor,
    taxableNetMinor,
    vatTotalMinor,
    totalPayableMinor,
    appliedCoupon: coupon,
  };
}
