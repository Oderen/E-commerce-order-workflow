import { useNavigate } from "react-router-dom";
import { useCartStore } from "../stores/cart.store.js";
import { useCustomerStore } from "../stores/customer.store.js";
import { clearSession } from "../stores/session.actions.js";

export function CustomerBadge() {
  const customer = useCustomerStore((state) => state.customer);
  const itemCount = useCartStore((state) => state.items.length);
  const navigate = useNavigate();

  if (!customer) {
    return null;
  }

  function handleChangeCustomer() {
    if (itemCount > 0) {
      const confirmed = window.confirm("Changing customer will clear your cart. Continue?");
      if (!confirmed) {
        return;
      }
    }
    clearSession();
    navigate("/products");
  }

  return (
    <div className="customer-badge">
      <span>
        {customer.email} ({customer.currency}, {customer.deliveryCountry})
      </span>
      <button type="button" onClick={handleChangeCustomer}>
        Change customer
      </button>
    </div>
  );
}
