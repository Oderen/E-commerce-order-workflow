import { listOrders, type ListOrdersResponse } from "../api/orders.js";
import { useCustomerStore } from "../stores/customer.store.js";
import { useAsyncResource } from "./use-async-resource.js";

export interface UseOrdersParams {
  status?: string;
  paymentStatus?: string;
  limit?: number;
  offset?: number;
}

export function useOrders(params: UseOrdersParams) {
  const email = useCustomerStore((state) => state.customer?.email ?? null);

  return useAsyncResource<ListOrdersResponse>(
    (signal) => {
      if (!email) {
        return Promise.reject(new Error("No customer resolved"));
      }
      return listOrders({ email, ...params }, signal);
    },
    [email, params.status, params.paymentStatus, params.limit, params.offset],
  );
}
