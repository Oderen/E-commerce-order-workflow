import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { requestRefund, simulatePayment } from "../api/orders.js";
import { ErrorPanel } from "../components/ErrorPanel.js";
import { isOrderNotPayableError } from "../features/orders/order-not-payable.js";
import { isOrderNotRefundableError } from "../features/orders/order-not-refundable.js";
import { useAction } from "../hooks/use-action.js";
import { useOrder } from "../hooks/use-order.js";
import { formatMoney, formatVatRate } from "../lib/money.js";
import { orderStatusLabels, paymentStatusLabels } from "../lib/labels.js";
import { statusBadgeClassName } from "../lib/status-badge.js";
import { PaymentOutcome } from "../types/enums.js";
import type { OrderDto } from "../types/api.js";

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const justCreated = Boolean((location.state as { justCreated?: boolean } | null)?.justCreated);

  const { data, error, isLoading, reload } = useOrder(id);
  const [paidOrder, setPaidOrder] = useState<OrderDto | null>(null);
  const order = paidOrder ?? data?.data;

  const {
    run: runSimulatePayment,
    isPending: isPaying,
    error: payError,
    reset: resetPayError,
  } = useAction((outcome: PaymentOutcome) => {
    if (!id) {
      return Promise.reject(new Error("Missing order id"));
    }
    return simulatePayment(id, outcome);
  });

  const {
    run: runRequestRefund,
    isPending: isRefunding,
    error: refundError,
    reset: resetRefundError,
  } = useAction(() => {
    if (!id) {
      return Promise.reject(new Error("Missing order id"));
    }
    return requestRefund(id);
  });

  async function handlePay(outcome: PaymentOutcome) {
    const result = await runSimulatePayment(outcome);
    if (result) {
      setPaidOrder(result.data);
    }
  }

  async function handleRefund() {
    const result = await runRequestRefund();
    if (result) {
      setPaidOrder(result.data);
    }
  }

  function handleRefresh() {
    resetPayError();
    resetRefundError();
    setPaidOrder(null);
    reload();
  }

  if (error?.status === 404) {
    return (
      <div className="empty-state">
        <p>Order not found.</p>
        <p>
          <Link to="/orders">Back to orders</Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      {justCreated && <p className="notice-success">Order placed successfully!</p>}

      <h1 className="page-header">Order detail</h1>

      <ErrorPanel error={error} />
      {isLoading && !order && <p>Loading order…</p>}

      {order && (
        <>
          <div aria-live="polite">
            <p>
              Order status:{" "}
              <span className={statusBadgeClassName(order.status)}>
                {orderStatusLabels[order.status] ?? order.status}
              </span>
            </p>
            <p style={{ marginTop: "0.5rem" }}>
              Payment status:{" "}
              <span className={statusBadgeClassName(order.paymentStatus)}>
                {paymentStatusLabels[order.paymentStatus] ?? order.paymentStatus}
              </span>
            </p>
          </div>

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
              {order.items.map((item) => (
                <tr key={item.productId}>
                  <td>{item.productName}</td>
                  <td>{item.quantity}</td>
                  <td>{formatMoney(item.unitPriceNetMinor, order.currency)}</td>
                  <td>{formatMoney(item.lineDiscountMinor, order.currency)}</td>
                  <td>{formatMoney(item.lineVatMinor, order.currency)}</td>
                  <td>{formatMoney(item.lineTotalMinor, order.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p style={{ marginTop: "1rem" }}>
            {order.appliedCoupon
              ? `Coupon ${order.appliedCoupon.code} - ${order.appliedCoupon.discountPercentage}% off`
              : "No coupon applied"}
          </p>

          <p style={{ marginTop: "0.5rem" }}>VAT rate: {formatVatRate(order.vatRateBps)}</p>

          <dl className="totals">
            <dt>Subtotal</dt>
            <dd>{formatMoney(order.totals.subtotalNetMinor, order.currency)}</dd>
            <dt>Discount</dt>
            <dd>{formatMoney(order.totals.discountTotalMinor, order.currency)}</dd>
            <dt>Taxable</dt>
            <dd>{formatMoney(order.totals.taxableNetMinor, order.currency)}</dd>
            <dt>VAT</dt>
            <dd>{formatMoney(order.totals.vatTotalMinor, order.currency)}</dd>
            <dt>Total payable</dt>
            <dd>{formatMoney(order.totals.totalPayableMinor, order.currency)}</dd>
          </dl>

          {order.status === "pending" &&
          (order.paymentStatus === "pending" || order.paymentStatus === "failed") ? (
            <div style={{ marginTop: "1rem" }}>
              {order.paymentStatus === "failed" && (
                <p className="error-text">The last payment attempt failed. You can try again.</p>
              )}
              <button
                type="button"
                className="primary"
                disabled={isPaying}
                onClick={() => handlePay(PaymentOutcome.SUCCESS)}
              >
                Simulate successful payment
              </button>{" "}
              <button
                type="button"
                disabled={isPaying}
                onClick={() => handlePay(PaymentOutcome.FAILURE)}
              >
                Simulate failed payment
              </button>
            </div>
          ) : order.paymentStatus === "paid" ? (
            <div style={{ marginTop: "1rem" }}>
              <p className="notice-success">Payment successful — your order is confirmed.</p>
              <button type="button" disabled={isRefunding} onClick={handleRefund}>
                Request refund
              </button>
            </div>
          ) : (
            <p className="product-card__note" style={{ marginTop: "1rem" }}>
              No payment actions are available for this order.
            </p>
          )}

          {payError && (
            <div className="error-panel">
              {isOrderNotPayableError(payError) && (
                <p className="error-text">
                  This order&apos;s payment status changed. Refresh to see the current state.
                </p>
              )}
              <p className="error-text">{payError.message}</p>
              <button type="button" onClick={handleRefresh}>
                Refresh order status
              </button>
            </div>
          )}

          {refundError && (
            <div className="error-panel">
              {isOrderNotRefundableError(refundError) && (
                <p className="error-text">
                  This order&apos;s payment status changed. Refresh to see the current state.
                </p>
              )}
              <p className="error-text">{refundError.message}</p>
              <button type="button" onClick={handleRefresh}>
                Refresh order status
              </button>
            </div>
          )}
        </>
      )}

      <p style={{ marginTop: "1rem" }}>
        <Link to="/orders">Back to orders</Link>
      </p>
    </div>
  );
}
