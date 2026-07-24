// ============================================================================
// src/app/routes.tsx
//
// Defines every page/URL in the app, and wraps the whole tree in our
// AuthProvider + CartProvider so any page can use useAuth()/useCart().
// ============================================================================

import { createBrowserRouter } from "react-router";
import { Outlet } from "react-router";
import { Toaster } from "sonner";

import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { RequireAuth } from "./components/RequireAuth";
import { RequireAdmin } from "./components/RequireAdmin";

import { HomePage } from "./pages/HomePage";
import { AllProductsPage } from "./pages/AllProductsPage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { SearchResultsPage } from "./pages/SearchResultsPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { CartPage } from "./pages/CartPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { OrderConfirmationPage } from "./pages/OrderConfirmationPage";
import { OrdersPage } from "./pages/OrdersPage";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { AdminProductFormPage } from "./pages/admin/AdminProductFormPage";

import { AuthProvider } from "../context/AuthContext";
import { CartProvider } from "../context/CartContext";

function Root() {
  return (
    <AuthProvider>
      <CartProvider>
        <div className="min-h-screen bg-[#0B0C10]">
          <Navbar />
          <Outlet />
          <Footer />
          {/* Renders toast notifications (e.g. "Added to cart!") anywhere in the app */}
          <Toaster position="top-right" theme="dark" />
        </div>
      </CartProvider>
    </AuthProvider>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, Component: HomePage },
      { path: "products", Component: AllProductsPage },
      { path: "product/:id", Component: ProductDetailPage },
      { path: "search", Component: SearchResultsPage },
      { path: "login", Component: LoginPage },
      { path: "register", Component: RegisterPage },
      { path: "cart", Component: CartPage },

      // These routes require the user to be logged in - RequireAuth
      // redirects to /login automatically if they aren't.
      { path: "checkout", element: <RequireAuth><CheckoutPage /></RequireAuth> },
      { path: "order-confirmation", element: <RequireAuth><OrderConfirmationPage /></RequireAuth> },
      { path: "orders", element: <RequireAuth><OrdersPage /></RequireAuth> },

      // Admin-only catalog management - RequireAdmin redirects non-admins away.
      { path: "admin", element: <RequireAdmin><AdminDashboardPage /></RequireAdmin> },
      { path: "admin/products/new", element: <RequireAdmin><AdminProductFormPage /></RequireAdmin> },
      { path: "admin/products/:id/edit", element: <RequireAdmin><AdminProductFormPage /></RequireAdmin> },
    ],
  },
]);