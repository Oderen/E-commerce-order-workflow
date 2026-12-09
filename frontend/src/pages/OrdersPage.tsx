import { Link, useSearchParams } from "react-router-dom";
import { ErrorPanel } from "../components/ErrorPanel.js";
import { useOrders } from "../hooks/use-orders.js";
import { ORDERS_PAGE_SIZE } from "../lib/constants.js";
import { formatDateTime } from "../lib/dates.js";
import { orderStatusLabels, paymentStatusLabels } from "../lib/labels.js";
import { formatMoney } from "../lib/money.js";
import { statusBadgeClassName } from "../lib/status-badge.js";

export function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") ?? undefined;
  const paymentStatus = searchParams.get("paymentStatus") ?? undefined;
  const offset = Number(searchParams.get("offset") ?? "0");

  const { data, error, isLoading, reload } = useOrders({
    status,
    paymentStatus,
    offset,
    limit: ORDERS_PAGE_SIZE,
  });

  function updateFilter(key: "status" | "paymentStatus", value: string | undefined) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.delete("offset");
    setSearchParams(next);
  }

  function goToOffset(nextOffset: number) {
    const next = new URLSearchParams(searchParams);
    next.set("offset", String(nextOffset));
    setSearchParams(next);
  }

  const meta = data?.meta;

  return (
    <div>
      <h1 className="page-header">Orders</h1>

      <div
        className="card"
        style={{ marginBottom: "1rem", display: "flex", gap: "1rem", alignItems: "center" }}
      >
        <label htmlFor="status-filter">Status</label>
        <select
          id="status-filter"
          value={status ?? ""}
          onChange={(event) => updateFilter("status", event.target.value || undefined)}
        >
          <option value="">All</option>
          {Object.entries(orderStatusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <label htmlFor="payment-status-filter">Payment status</label>
        <select
          id="payment-status-filter"
          value={paymentStatus ?? ""}
          onChange={(event) => updateFilter("paymentStatus", event.target.value || undefined)}
        >
          <option value="">All</option>
          {Object.entries(paymentStatusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <ErrorPanel error={error} onRetry={reload} />
      {isLoading && !data && <p>Loading orders…</p>}

      {meta && meta.total === 0 && (
        <p className="empty-state">
          You have no orders yet. <Link to="/products">Browse products</Link>
        </p>
      )}

      <ul className="order-list">
        {data?.data.map((order) => (
          <li key={order.id} className="order-list__item">
            <Link to={`/orders/${order.id}`}>
              <span className="order-list__id">Order #{order.id}</span>
              <span className={statusBadgeClassName(order.status)}>
                Order: {orderStatusLabels[order.status] ?? order.status}
              </span>
              <span className={statusBadgeClassName(order.paymentStatus)}>
                Payment: {paymentStatusLabels[order.paymentStatus] ?? order.paymentStatus}
              </span>
              <span>Total: {formatMoney(order.totalPayableMinor, order.currency)}</span>
              <span>Items: {order.itemCount}</span>
              <span>Created: {formatDateTime(order.createdAt)}</span>
            </Link>
          </li>
        ))}
      </ul>

      {meta && meta.total > 0 && (
        <nav className="pagination">
          <button
            type="button"
            disabled={offset <= 0}
            onClick={() => goToOffset(Math.max(0, offset - ORDERS_PAGE_SIZE))}
          >
            Prev
          </button>
          <span>
            {offset + 1}-{Math.min(offset + ORDERS_PAGE_SIZE, meta.total)} of {meta.total}
          </span>
          <button
            type="button"
            disabled={offset + ORDERS_PAGE_SIZE >= meta.total}
            onClick={() => goToOffset(offset + ORDERS_PAGE_SIZE)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
