import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useCustomerStore } from "../stores/customer.store.js";

export function RequireCustomer() {
  const customer = useCustomerStore((state) => state.customer);
  const location = useLocation();

  if (!customer) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/sign-in?next=${next}`} replace />;
  }

  return <Outlet />;
}
