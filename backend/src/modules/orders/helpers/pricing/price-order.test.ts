import { describe, expect, it } from "vitest";

import { DeliveryCountry, OrderCurrency, ProductCategory } from "../../../../common/types/enums.js";
import { priceOrder, type PricingCoupon, type PricingLineInput } from "./price-order.js";

const gbLine = (overrides: Partial<PricingLineInput> = {}): PricingLineInput => ({
  productId: "product-1",
  productName: "Desk",
  productCategory: ProductCategory.FURNITURE,
  unitPriceNetMinor: 10_000,
  quantity: 1,
  ...overrides,
});

const furnitureCoupon = (overrides: Partial<PricingCoupon> = {}): PricingCoupon => ({
  couponId: 1,
  code: "FURN10",
  discountPercentage: 10,
  category: ProductCategory.FURNITURE,
  ...overrides,
});

describe("priceOrder", () => {
  it("prices a single line with no coupon using the GB VAT rate", () => {
    const result = priceOrder({
      currency: OrderCurrency.GBP,
      deliveryCountry: DeliveryCountry.GB,
      lines: [gbLine()],
      coupon: null,
    });

    expect(result.subtotalNetMinor).toBe(10_000);
    expect(result.discountTotalMinor).toBe(0);
    expect(result.taxableNetMinor).toBe(10_000);
    expect(result.vatTotalMinor).toBe(2_000);
    expect(result.totalPayableMinor).toBe(12_000);
    expect(result.appliedCoupon).toBeNull();
    expect(result.lines[0]?.discountApplied).toBe(false);
  });

  it("uses the IE VAT rate for IE orders", () => {
    const result = priceOrder({
      currency: OrderCurrency.EUR,
      deliveryCountry: DeliveryCountry.IE,
      lines: [gbLine()],
      coupon: null,
    });

    expect(result.vatRateBps).toBe(2300);
    expect(result.vatTotalMinor).toBe(2_300);
    expect(result.totalPayableMinor).toBe(12_300);
  });

  it("applies a category-matched coupon's discount before VAT", () => {
    const result = priceOrder({
      currency: OrderCurrency.GBP,
      deliveryCountry: DeliveryCountry.GB,
      lines: [gbLine()],
      coupon: furnitureCoupon(),
    });

    expect(result.discountTotalMinor).toBe(1_000);
    expect(result.taxableNetMinor).toBe(9_000);
    expect(result.vatTotalMinor).toBe(1_800);
    expect(result.totalPayableMinor).toBe(10_800);
    expect(result.lines[0]?.discountApplied).toBe(true);
  });

  it("does not discount a line whose category doesn't match a category-scoped coupon", () => {
    const result = priceOrder({
      currency: OrderCurrency.GBP,
      deliveryCountry: DeliveryCountry.GB,
      lines: [gbLine({ productCategory: ProductCategory.ELECTRONICS })],
      coupon: furnitureCoupon(),
    });

    expect(result.discountTotalMinor).toBe(0);
    expect(result.lines[0]?.discountApplied).toBe(false);
    expect(result.totalPayableMinor).toBe(12_000);
  });

  it("applies a category-less (null) coupon to every line regardless of category", () => {
    const result = priceOrder({
      currency: OrderCurrency.GBP,
      deliveryCountry: DeliveryCountry.GB,
      lines: [
        gbLine({ productId: "p1", productCategory: ProductCategory.FURNITURE }),
        gbLine({ productId: "p2", productCategory: ProductCategory.ELECTRONICS }),
      ],
      coupon: furnitureCoupon({ category: null }),
    });

    expect(result.lines.every((line) => line.discountApplied)).toBe(true);
    expect(result.discountTotalMinor).toBe(2_000);
  });

  it("only discounts the matching lines in a mixed-category cart", () => {
    const result = priceOrder({
      currency: OrderCurrency.GBP,
      deliveryCountry: DeliveryCountry.GB,
      lines: [
        gbLine({ productId: "p1", productCategory: ProductCategory.FURNITURE }),
        gbLine({ productId: "p2", productCategory: ProductCategory.ELECTRONICS }),
      ],
      coupon: furnitureCoupon(),
    });

    const [furnitureLine, electronicsLine] = result.lines;
    expect(furnitureLine?.discountApplied).toBe(true);
    expect(electronicsLine?.discountApplied).toBe(false);
    expect(result.discountTotalMinor).toBe(1_000);
  });

  it("multiplies unit price by quantity before discount and VAT", () => {
    const result = priceOrder({
      currency: OrderCurrency.GBP,
      deliveryCountry: DeliveryCountry.GB,
      lines: [gbLine({ quantity: 3 })],
      coupon: null,
    });

    expect(result.subtotalNetMinor).toBe(30_000);
    expect(result.vatTotalMinor).toBe(6_000);
    expect(result.totalPayableMinor).toBe(36_000);
  });

  it("rounds discount and VAT half-up per line, matching applyPercentage/applyRateBps", () => {
    const result = priceOrder({
      currency: OrderCurrency.GBP,
      deliveryCountry: DeliveryCountry.GB,
      lines: [gbLine({ unitPriceNetMinor: 333, quantity: 1 })],
      coupon: furnitureCoupon({ discountPercentage: 15 }),
    });

    // 333 * 15 = 4995 -> (4995 + 50) / 100 = 50.45 -> floor = 50
    expect(result.lines[0]?.lineDiscountMinor).toBe(50);
    // taxable = 283, VAT 20% -> (283*2000+5000)/10000 = 57.1 -> floor = 57
    expect(result.lines[0]?.lineTaxableNetMinor).toBe(283);
    expect(result.lines[0]?.lineVatMinor).toBe(57);
    expect(result.totalPayableMinor).toBe(340);
  });

  it("sums per-line rounding independently rather than rounding the order total once", () => {
    const result = priceOrder({
      currency: OrderCurrency.GBP,
      deliveryCountry: DeliveryCountry.GB,
      lines: [
        gbLine({ productId: "p1", unitPriceNetMinor: 333 }),
        gbLine({ productId: "p2", unitPriceNetMinor: 333 }),
      ],
      coupon: furnitureCoupon({ discountPercentage: 15 }),
    });

    const perLineTotal = result.lines.reduce((sum, line) => sum + line.lineTotalMinor, 0);
    expect(result.totalPayableMinor).toBe(perLineTotal);
    expect(result.totalPayableMinor).toBe(340 * 2);
  });
});
