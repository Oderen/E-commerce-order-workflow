import { describe, expect, it } from "vitest";

import { UnprocessableEntityError } from "../../../common/errors/unprocessable-entity-error.js";
import { ProductCategory } from "../../../common/types/enums.js";
import type { DiscountCoupon } from "../../../database/entities/discount-coupon.entity.js";
import { resolveCoupon } from "./resolve-coupon.helper.js";
import type { PricingLineInput } from "./pricing/price-order.js";

const coupon = (overrides: Partial<DiscountCoupon> = {}): DiscountCoupon =>
  ({
    id: 1,
    code: "FURN10",
    expired: false,
    discountPercentage: 10,
    category: ProductCategory.FURNITURE,
    ...overrides,
  }) as DiscountCoupon;

const line = (overrides: Partial<PricingLineInput> = {}): PricingLineInput => ({
  productId: "product-1",
  productName: "Desk",
  productCategory: ProductCategory.FURNITURE,
  unitPriceNetMinor: 10_000,
  quantity: 1,
  ...overrides,
});

describe("resolveCoupon", () => {
  it("resolves a valid, category-matched coupon to its pricing shape", () => {
    const result = resolveCoupon([coupon()], "FURN10", [line()]);

    expect(result).toEqual({
      couponId: 1,
      code: "FURN10",
      discountPercentage: 10,
      category: ProductCategory.FURNITURE,
    });
  });

  it("matches the coupon code case-insensitively and trims whitespace", () => {
    const result = resolveCoupon([coupon({ code: "Furn10" })], " furn10 ", [line()]);

    expect(result.code).toBe("Furn10");
  });

  it("throws when no coupon on the customer matches the requested code", () => {
    expect(() => resolveCoupon([coupon()], "OTHER", [line()])).toThrow(UnprocessableEntityError);
  });

  it("throws when the matched coupon is expired", () => {
    expect(() => resolveCoupon([coupon({ expired: true })], "FURN10", [line()])).toThrow(
      UnprocessableEntityError,
    );
  });

  it("throws when the discount percentage is out of the valid 0-100 range", () => {
    expect(() => resolveCoupon([coupon({ discountPercentage: 150 })], "FURN10", [line()])).toThrow(
      UnprocessableEntityError,
    );
    expect(() => resolveCoupon([coupon({ discountPercentage: -5 })], "FURN10", [line()])).toThrow(
      UnprocessableEntityError,
    );
  });

  it("throws when the coupon's category doesn't match any line in the cart", () => {
    expect(() =>
      resolveCoupon([coupon({ category: ProductCategory.ELECTRONICS })], "FURN10", [line()]),
    ).toThrow(UnprocessableEntityError);
  });

  it("allows a category-matched coupon when at least one line matches in a mixed cart", () => {
    const result = resolveCoupon([coupon()], "FURN10", [
      line({ productId: "p1", productCategory: ProductCategory.ELECTRONICS }),
      line({ productId: "p2", productCategory: ProductCategory.FURNITURE }),
    ]);

    expect(result.couponId).toBe(1);
  });

  it("allows a category-less (null) coupon regardless of cart contents", () => {
    const result = resolveCoupon([coupon({ category: null })], "FURN10", [
      line({ productCategory: ProductCategory.ELECTRONICS }),
    ]);

    expect(result.category).toBeNull();
  });

  it("only considers the requesting customer's own coupons, not other customers'", () => {
    expect(() => resolveCoupon([], "FURN10", [line()])).toThrow(UnprocessableEntityError);
  });
});
