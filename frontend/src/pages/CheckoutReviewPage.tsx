import { Link, useNavigate } from "react-router-dom";
import { createOrder, quoteOrder } from "../api/orders.js";
import { ErrorPanel } from "../components/ErrorPanel.js";
import { buildOrderRequest } from "../features/orders/build-order-request.js";
import { isUnsupportedDeliveryCountryError } from "../features/orders/unsupported-delivery-country.js";
import { resolveUnitPriceMinor } from "../features/products/product-pricing.js";
import { useAction } from "../hooks/use-action.js";
import { useAsyncResource } from "../hooks/use-async-resource.js";
import { formatMoney, formatVatRate } from "../lib/money.js";
import { useCartStore } from "../stores/cart.store.js";
import { useCustomerStore } from "../stores/customer.store.js";
import type { OrderQuoteDto } from "../types/api.js";

export function CheckoutReviewPage() {
  const items = useCartStore((state) => state.items);
  const couponCode = useCartStore((state) => state.couponCode);
  const customer = useCustomerStore((state) => state.customer);
  const clearCart = useCartStore((state) => state.clear);
  const removeItem = useCartStore((state) => state.removeItem);
  const navigate = useNavigate();

  const email = customer?.email ?? "";
  const requestBody = buildOrderRequest(items, couponCode, email);

  const {
    data: quoteResponse,
    error: quoteError,
    isLoading,
    reload,
  } = useAsyncResource<{ data: OrderQuoteDto }>(
    (signal) => quoteOrder(requestBody, signal),
    [JSON.stringify(requestBody)],
  );

  const { run: placeOrder, isPending, error: placeError } = useAction(createOrder);

  async function handlePlaceOrder() {
    const result = await placeOrder(requestBody);
    if (result) {
      clearCart();
      navigate(`/orders/${result.data.id}`, { replace: true, state: { justCreated: true } });
    }
  }

  const quote = quoteResponse?.data;

  if (items.length === 0) {
    return (
      <div>
        <h1 className="page-header">Checkout review</h1>
        <p className="empty-state">
          Your cart is empty. <Link to="/products">Browse products</Link>
        </p>
      </div>
    );
  }

  const unavailableLines = customer
    ? items.filter((item) => resolveUnitPriceMinor(item.priceList, customer.currency) === null)
    : [];

  const countryBlocked =
    isUnsupportedDeliveryCountryError(quoteError) || isUnsupportedDeliveryCountryError(placeError);
  const countryBlockedMessage = isUnsupportedDeliveryCountryError(quoteError)
    ? quoteError?.message
    : placeError?.message;

  return (
    <div>
      <div className="page-header">
        <h1>Checkout review</h1>
        {customer && (
          <p>
            {customer.email} - {customer.deliveryCountry} - {quote?.currency ?? customer.currency}
          </p>
        )}
      </div>

      {countryBlocked ? (
        <div className="error-panel" aria-live="polite">
          <h2>We can&apos;t deliver to {customer?.deliveryCountry} yet</h2>
          <p className="error-text">{countryBlockedMessage}</p>
          <p>
            <Link to="/cart">Back to cart</Link> · <Link to="/products">Browse products</Link>
          </p>
        </div>
      ) : unavailableLines.length > 0 ? (
        <div className="error-panel">
          <h2>Not available in {customer?.currency}</h2>
          <p>Remove these items to place your order.</p>
          <ul>
            {unavailableLines.map((item) => (
              <li key={item.productId}>
                {item.productName}{" "}
                <button type="button" onClick={() => removeItem(item.productId)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <ErrorPanel error={quoteError} onRetry={reload} />
          {isLoading && !quote && <p>Loading quote…</p>}
        </>
      )}

      {quote && unavailableLines.length === 0 && !countryBlocked && (
        <>
          <table style={{ marginTop: "1rem" }}>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Unit price</th>
                <th>Discount</th>
                <th>VAT</th>
                <th>Line total</th>
              </tr>
            </thead>
            <tbody>
              {quote.items.map((item) => (
                <tr key={item.productId}>
                  <td>{item.productName}</td>
                  <td>{item.quantity}</td>
                  <td>{formatMoney(item.unitPriceNetMinor, quote.currency)}</td>
                  <td>{formatMoney(item.lineDiscountMinor, quote.currency)}</td>
                  <td>{formatMoney(item.lineVatMinor, quote.currency)}</td>
                  <td>{formatMoney(item.lineTotalMinor, quote.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p style={{ marginTop: "1rem" }}>
            {quote.appliedCoupon
              ? `Coupon ${quote.appliedCoupon.code} - ${quote.appliedCoupon.discountPercentage}% off`
              : "No coupon applied"}
          </p>

          <p style={{ marginTop: "0.5rem" }}>VAT rate: {formatVatRate(quote.vatRateBps)}</p>

          <dl className="totals">
            <dt>Subtotal</dt>
            <dd>{formatMoney(quote.totals.subtotalNetMinor, quote.currency)}</dd>
            <dt>Discount</dt>
            <dd>{formatMoney(quote.totals.discountTotalMinor, quote.currency)}</dd>
            <dt>Taxable</dt>
            <dd>{formatMoney(quote.totals.taxableNetMinor, quote.currency)}</dd>
            <dt>VAT</dt>
            <dd>{formatMoney(quote.totals.vatTotalMinor, quote.currency)}</dd>
            <dt>Total payable</dt>
            <dd>{formatMoney(quote.totals.totalPayableMinor, quote.currency)}</dd>
          </dl>

          {placeError && !countryBlocked && (
            <div className="error-panel">
              <p className="error-text">{placeError.message}</p>
              <button type="button" onClick={reload}>
                Re-check order
              </button>
            </div>
          )}

          <button
            type="button"
            className="primary"
            disabled={isPending}
            onClick={handlePlaceOrder}
            style={{ marginTop: "1rem" }}
          >
            Place order
          </button>
        </>
      )}
    </div>
  );
}
