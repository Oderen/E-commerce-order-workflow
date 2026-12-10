import { collectDefaultMetrics, Counter, Histogram, Registry } from "prom-client";

export const metricsRegistry = new Registry();

collectDefaultMetrics({ register: metricsRegistry });

export const httpRequestDurationSeconds = new Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 3, 5],
  registers: [metricsRegistry],
});

export const httpRequestsTotal = new Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code"],
  registers: [metricsRegistry],
});

export const orderPaymentAttemptsTotal = new Counter({
  name: "order_payment_attempts_total",
  help: "Total number of simulated order payment attempts",
  labelNames: ["outcome"],
  registers: [metricsRegistry],
});

export const orderRefundsTotal = new Counter({
  name: "order_refunds_total",
  help: "Total number of simulated order refunds",
  registers: [metricsRegistry],
});

export const ordersExpiredTotal = new Counter({
  name: "orders_expired_total",
  help: "Total number of orders auto-expired for an unpaid order",
  registers: [metricsRegistry],
});

export const orderExpirySweepRunsTotal = new Counter({
  name: "order_expiry_sweep_runs_total",
  help: "Total number of order-expiry sweep job runs",
  labelNames: ["result"],
  registers: [metricsRegistry],
});

export const orderExpirySweepDurationSeconds = new Histogram({
  name: "order_expiry_sweep_duration_seconds",
  help: "Duration of order-expiry sweep job runs in seconds",
  buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 3, 5],
  registers: [metricsRegistry],
});

export const emailNotificationsEnqueuedTotal = new Counter({
  name: "email_notifications_enqueued_total",
  help: "Total number of email notifications enqueued",
  labelNames: ["type"],
  registers: [metricsRegistry],
});

export const emailSendAttemptsTotal = new Counter({
  name: "email_send_attempts_total",
  help: "Total number of email send attempts, by outcome",
  labelNames: ["type", "result"],
  registers: [metricsRegistry],
});

export const emailSendRunsTotal = new Counter({
  name: "email_send_runs_total",
  help: "Total number of send-pending-emails job runs",
  labelNames: ["result"],
  registers: [metricsRegistry],
});

export const emailSendDurationSeconds = new Histogram({
  name: "email_send_duration_seconds",
  help: "Duration of send-pending-emails job runs in seconds",
  buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 3, 5],
  registers: [metricsRegistry],
});
