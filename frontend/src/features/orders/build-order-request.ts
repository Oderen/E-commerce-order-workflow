import type { CartItem } from "../../stores/cart.store.js";
import type { OrderRequestBody } from "../../types/api.js";

// The only place either /orders/quote or POST /orders request bodies get built; both call sites
// must use it with the same inputs so a quoted order can never price differently from the order
// actually created.
export function buildOrderRequest(
  items: CartItem[],
  couponCode: string | null,
  email: string,
): OrderRequestBody {
  const body: OrderRequestBody = {
    email: email.trim().toLowerCase(),
    items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
  };

  const trimmedCoupon = couponCode?.trim();
  if (trimmedCoupon) {
    body.couponCode = trimmedCoupon;
  }

  return body;
}
