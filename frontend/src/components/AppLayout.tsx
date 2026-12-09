import { Link, Outlet } from "react-router-dom";
import { useCartStore } from "../stores/cart.store.js";
import { selectLineCount } from "../stores/cart-selectors.js";
import { CustomerBadge } from "./CustomerBadge.js";

export function AppLayout() {
  const lineCount = useCartStore(selectLineCount);

  return (
    <div>
      <header className="app-header">
        <Link to="/products" className="app-header__brand">
          Fena
        </Link>
        <nav className="app-nav">
          <Link to="/products">Products</Link>
          <Link to="/cart">Shopping Cart ({lineCount})</Link>
          <Link to="/orders">Orders</Link>
        </nav>
        <CustomerBadge />
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
