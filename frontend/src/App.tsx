import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import { AppBootstrap } from "./components/AppBootstrap.js";
import { AppLayout } from "./components/AppLayout.js";
import { RequireCustomer } from "./routes/RequireCustomer.js";
import { CartPage } from "./pages/CartPage.js";
import { CheckoutReviewPage } from "./pages/CheckoutReviewPage.js";
import { SignInPage } from "./pages/SignInPage.js";
import { NotFoundPage } from "./pages/NotFoundPage.js";
import { OrderDetailPage } from "./pages/OrderDetailPage.js";
import { OrdersPage } from "./pages/OrdersPage.js";
import { ProductsPage } from "./pages/ProductsPage.js";

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: "/", element: <Navigate to="/products" replace /> },
      { path: "/products", element: <ProductsPage /> },
      { path: "/sign-in", element: <SignInPage /> },
      { path: "/cart", element: <CartPage /> },
      {
        element: <RequireCustomer />,
        children: [
          { path: "/checkout", element: <CheckoutReviewPage /> },
          { path: "/orders", element: <OrdersPage /> },
        ],
      },
      { path: "/orders/:id", element: <OrderDetailPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

function App() {
  return (
    <AppBootstrap>
      <RouterProvider router={router} />
    </AppBootstrap>
  );
}

export default App;
