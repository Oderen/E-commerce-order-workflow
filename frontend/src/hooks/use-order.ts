import { getOrderById } from "../api/orders.js";
import type { OrderDto } from "../types/api.js";
import { useAsyncResource } from "./use-async-resource.js";

export function useOrder(id: string | undefined) {
  return useAsyncResource<{ data: OrderDto }>(
    (signal) => {
      if (!id) {
        return Promise.reject(new Error("Missing order id"));
      }
      return getOrderById(id, signal);
    },
    [id],
  );
}
