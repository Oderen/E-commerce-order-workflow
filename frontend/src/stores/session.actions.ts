import { ApiError } from "../api/api-error.js";
import { resolveCustomer } from "../api/customers.js";
import { useCartStore } from "./cart.store.js";
import { useCustomerStore, type ResolvedCustomer } from "./customer.store.js";

export function applyCustomer(customer: ResolvedCustomer): void {
  useCustomerStore.getState().resolved(customer);

  const cart = useCartStore.getState();
  // A guest cart (ownerEmail === null) is adopted, not cleared, so signing in at checkout
  // doesn't destroy items the visitor already added. Currency differences between what the
  // cart snapshotted and the signed-in customer's currency are handled at display time by
  // re-resolving each line's priceList, not by wiping the cart here.
  if (cart.ownerEmail === null) {
    cart.setOwner(customer.email);
  } else if (cart.ownerEmail !== customer.email) {
    cart.clear();
    cart.setOwner(customer.email);
  }
}

export function clearSession(): void {
  useCustomerStore.getState().clear();
  useCartStore.getState().clear();
}

export async function resolveCustomerAndApply(email: string): Promise<ResolvedCustomer> {
  useCustomerStore.getState().beginResolve(email);
  try {
    const customer = await resolveCustomer(email);
    applyCustomer(customer);
    return customer;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not resolve customer";
    useCustomerStore.getState().failed(message);
    throw error;
  }
}

export function handleCustomerNotFound(error: ApiError): boolean {
  if (error.status === 404) {
    clearSession();
    return true;
  }
  return false;
}
