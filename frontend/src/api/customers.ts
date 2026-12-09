import { listProducts } from "./products.js";

// There is no dedicated customers endpoint, so we resolve a customer by piggybacking on
// GET /products?email=... and reading the `meta.customer` it returns (a deliberate workaround).
export async function resolveCustomer(
  email: string,
  signal?: AbortSignal,
): Promise<{ email: string; currency: string; deliveryCountry: string }> {
  const result = await listProducts({ email, limit: 1 }, signal);
  // The backend throws a 404 ApiError when `email` doesn't match a customer, so by the time we
  // get here `meta.customer` is always populated; the 404 case throws through to the caller.
  return result.meta.customer as { email: string; currency: string; deliveryCountry: string };
}
