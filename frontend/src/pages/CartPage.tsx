import { useState } from "react";
import { Link } from "react-router-dom";
import { quoteOrder } from "../api/orders.js";
import { QuantityStepper } from "../components/QuantityStepper.js";
import { buildOrderRequest } from "../features/orders/build-order-request.js";
import {
  DISPLAY_CURRENCY_FALLBACK,
  resolveUnitPriceMinor,
} from "../features/products/product-pricing.js";
import { useAction } from "../hooks/use-action.js";
import { formatMoney } from "../lib/money.js";
import {
  selectEstimatedNetMinorFor,
  selectUnresolvableLinesFor,
} from "../stores/cart-selectors.js";
import { useCartStore } from "../stores/cart.store.js";
import { useCustomerStore } from "../stores/customer.store.js";

export function CartPage() {
  const items = useCartStore((state) => state.items);
  const couponCode = useCartStore((state) => state.couponCode);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const setCoupon = useCartStore((state) => state.setCoupon);
  const customer = useCustomerStore((state) => state.customer);
  const [couponInput, setCouponInput] = useState(couponCode ?? "");

  const currency = customer?.currency ?? DISPLAY_CURRENCY_FALLBACK;
  const estimatedNetMinor = useCartStore(selectEstimatedNetMinorFor(currency));
  const unresolvableCount = useCartStore(selectUnresolvableLinesFor(currency));

  const {
    run: applyCoupon,
    isPending,
    error,
    data,
  } = useAction(async (code: string) => {
    if (!customer) {
      throw new Error("No customer resolved");
    }
    const body = buildOrderRequest(items, code, customer.email);
    return quoteOrder(body);
  });

  async function handleApplyCoupon() {
    if (!customer) {
      setCoupon(couponInput.trim().toUpperCase() || null);
      return;
    }
    const result = await applyCoupon(couponInput);
    if (result) {
      setCoupon(couponInput.trim().toUpperCase());
    }
  }

  return (
    <div>
      <h1 className="page-header">Shopping Cart</h1>

      {items.length === 0 && (
        <p className="empty-state">
          Your cart is empty. <Link to="/products">Browse products</Link>
        </p>
      )}

      <ul className="cart-list">
        {items.map((item) => {
          const lineUnitMinor = resolveUnitPriceMinor(item.priceList, currency);
          return (
            <li key={item.productId} className="cart-list__item">
              <span className="cart-list__name">{item.productName}</span>
              <QuantityStepper
                quantity={item.quantity}
                onChange={(next) => setQuantity(item.productId, next)}
              />
              {lineUnitMinor != null ? (
                <>
                  <span>Unit price: {formatMoney(lineUnitMinor, currency)}</span>
                  <span>
                    Line-item estimate: {formatMoney(lineUnitMinor * item.quantity, currency)}
                  </span>
                </>
              ) : (
                <>
                  <span>Unit price: —</span>
                  <span>Line-item estimate: —</span>
                  <p className="product-card__note">
                    Not available in {currency} — remove it to continue.
                  </p>
                </>
              )}
              <button type="button" onClick={() => removeItem(item.productId)}>
                Remove
              </button>
            </li>
          );
        })}
      </ul>

      <div
        className="card"
        style={{ marginTop: "1rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}
      >
        <label htmlFor="coupon">Coupon code</label>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <input
            id="coupon"
            value={couponInput}
            onChange={(event) => setCouponInput(event.target.value)}
          />
          <button type="button" disabled={isPending} onClick={handleApplyCoupon}>
            {customer ? "Apply" : "Save code"}
          </button>
        </div>
        {!customer && <p>We&apos;ll check this code at checkout.</p>}
        {data && (
          <p className="notice-success">
            Coupon applied
            {data.data.appliedCoupon ? ` - ${data.data.appliedCoupon.discountPercentage}% off` : ""}
          </p>
        )}
        {error && <p className="error-text">{error.message}</p>}
      </div>

      <p style={{ marginTop: "1rem" }}>
        Estimated subtotal (excludes VAT and discounts): {formatMoney(estimatedNetMinor, currency)}
      </p>
      {!customer && (
        <p>Estimated in GBP — your final currency, VAT and discounts are confirmed at checkout.</p>
      )}
      {unresolvableCount > 0 && (
        <p className="error-text">
          {unresolvableCount} item(s) aren&apos;t available in {currency} and are excluded from this
          estimate.
        </p>
      )}

      <div style={{ marginTop: "1rem" }}>
        {items.length === 0 ? (
          <button type="button" disabled>
            Go to checkout
          </button>
        ) : (
          <Link to="/checkout">
            <button type="button" className="primary">
              {customer ? "Go to checkout" : "Sign in to checkout"}
            </button>
          </Link>
        )}
      </div>
    </div>
  );
}
