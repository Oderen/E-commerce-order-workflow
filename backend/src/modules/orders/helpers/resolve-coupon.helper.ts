import { UnprocessableEntityError } from "../../../common/errors/unprocessable-entity-error.js";
import type { DiscountCoupon } from "../../../database/entities/discount-coupon.entity.js";
import type { PricingCoupon, PricingLineInput } from "./pricing/price-order.js";

/**
 * Resolves a requested coupon code against the requesting customer's own coupons only.
 * Throws UnprocessableEntityError (422) on any ineligibility.
 */
export function resolveCoupon(
  coupons: DiscountCoupon[],
  requestedCode: string,
  lines: PricingLineInput[],
): PricingCoupon {
  const normalizedCode = requestedCode.trim().toUpperCase();

  const coupon = coupons.find(
    (candidate) => candidate.code.trim().toUpperCase() === normalizedCode,
  );

  if (!coupon) {
    throw new UnprocessableEntityError(`Coupon ${requestedCode} not found`);
  }

  if (coupon.expired) {
    throw new UnprocessableEntityError(`Coupon ${requestedCode} has expired`);
  }

  if (coupon.discountPercentage < 0 || coupon.discountPercentage > 100) {
    throw new UnprocessableEntityError(
      `Coupon ${requestedCode} does not apply to any item in this cart (category: ${coupon.category})`,
    );
  }

  if (coupon.category !== null) {
    const cartHasMatchingCategory = lines.some((line) => line.productCategory === coupon.category);

    if (!cartHasMatchingCategory) {
      throw new UnprocessableEntityError(
        `Coupon ${requestedCode} does not apply to any item in this cart (category: ${coupon.category})`,
      );
    }
  }

  return {
    couponId: coupon.id,
    code: coupon.code,
    discountPercentage: coupon.discountPercentage,
    category: coupon.category,
  };
}
