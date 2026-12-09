import { Link, useLocation, useParams } from "react-router-dom";
import { ErrorPanel } from "../components/ErrorPanel.js";
import { useOrder } from "../hooks/use-order.js";
import { formatMoney, formatVatRate } from "../lib/money.js";
import { orderStatusLabels, paymentStatusLabels } from "../lib/labels.js";

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const justCreated = Boolean((location.state as { justCreated?: boolean } | null)?.justCreated);

  const { data, error, isLoading } = useOrder(id);
  const order = data?.data;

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
          <p>
            Order status:{" "}
            <span className="status-badge">{orderStatusLabels[order.status] ?? order.status}</span>
          </p>
          <p style={{ marginTop: "0.5rem" }}>
            Payment status:{" "}
            <span className="status-badge">
              {paymentStatusLabels[order.paymentStatus] ?? order.paymentStatus}
            </span>
          </p>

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

          <p className="product-card__note" style={{ marginTop: "1rem" }}>
            Payment and refund actions are not available yet.
          </p>
        </>
      )}

      <p style={{ marginTop: "1rem" }}>
        <Link to="/orders">Back to orders</Link>
      </p>
    </div>
  );
}
