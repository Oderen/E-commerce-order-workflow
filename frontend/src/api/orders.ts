import { request } from "./client.js";
import type {
  ListMeta,
  OrderDto,
  OrderQuoteDto,
  OrderRequestBody,
  OrderSummaryDto,
} from "../types/api.js";
import type { PaymentOutcome } from "../types/enums.js";

export interface ListOrdersParams {
  email: string;
  status?: string;
  paymentStatus?: string;
  limit?: number;
  offset?: number;
}

export interface ListOrdersResponse {
  data: OrderSummaryDto[];
  meta: ListMeta;
}

export function quoteOrder(
  body: OrderRequestBody,
  signal?: AbortSignal,
): Promise<{ data: OrderQuoteDto }> {
  return request<{ data: OrderQuoteDto }>("/orders/quote", { method: "POST", body, signal });
}

export function createOrder(
  body: OrderRequestBody,
  signal?: AbortSignal,
): Promise<{ data: OrderDto }> {
  return request<{ data: OrderDto }>("/orders", { method: "POST", body, signal });
}

export function listOrders(
  params: ListOrdersParams,
  signal?: AbortSignal,
): Promise<ListOrdersResponse> {
  return request<ListOrdersResponse>("/orders", { query: { ...params }, signal });
}

export function getOrderById(id: string, signal?: AbortSignal): Promise<{ data: OrderDto }> {
  return request<{ data: OrderDto }>(`/orders/${id}`, { signal });
}

export function simulatePayment(
  id: string,
  outcome: PaymentOutcome,
  signal?: AbortSignal,
): Promise<{ data: OrderDto }> {
  return request<{ data: OrderDto }>(`/orders/${id}/payments`, {
    method: "POST",
    body: { outcome },
    signal,
  });
}

export function requestRefund(id: string, signal?: AbortSignal): Promise<{ data: OrderDto }> {
  return request<{ data: OrderDto }>(`/orders/${id}/refunds`, { method: "POST", signal });
}
