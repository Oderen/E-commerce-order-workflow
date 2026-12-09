import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ResolvedCustomer {
  email: string;
  currency: string;
  deliveryCountry: string;
}

export type CustomerStatus = "idle" | "resolving" | "resolved" | "error";

interface CustomerState {
  email: string | null;
  customer: ResolvedCustomer | null;
  status: CustomerStatus;
  error: string | null;
  beginResolve: (email: string) => void;
  resolved: (customer: ResolvedCustomer) => void;
  failed: (message: string) => void;
  clear: () => void;
}

export const useCustomerStore = create<CustomerState>()(
  persist(
    (set) => ({
      email: null,
      customer: null,
      status: "idle",
      error: null,
      beginResolve: (email) => set({ email, status: "resolving", error: null }),
      resolved: (customer) =>
        set({ email: customer.email, customer, status: "resolved", error: null }),
      failed: (message) => set({ customer: null, status: "error", error: message }),
      clear: () => set({ email: null, customer: null, status: "idle", error: null }),
    }),
    {
      name: "fena.customer.v1",
      partialize: (state) => ({ email: state.email, customer: state.customer }),
    },
  ),
);
