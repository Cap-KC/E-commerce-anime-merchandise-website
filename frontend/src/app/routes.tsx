// ============================================================================
// src/app/routes.tsx
// ============================================================================

import { createBrowserRouter, Link, Outlet } from "react-router";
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
import { InfoPage } from "./pages/InfoPage";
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
          <Toaster position="top-right" theme="dark" />
        </div>
      </CartProvider>
    </AuthProvider>
  );
}

function NotFoundPage() {
  return (
    <div className="bg-[#0B0C10] min-h-[65vh] flex flex-col items-center justify-center px-6 text-center">
      <p className="text-[#FF6B35] font-bold text-sm uppercase tracking-widest mb-2">404</p>
      <h1 className="text-4xl font-bold text-white mb-3">Page Not Found</h1>
      <p className="text-[#C5C6C7] mb-8">The page you're looking for doesn't exist or has been moved.</p>
      <Link to="/" className="bg-[#FF6B35] hover:bg-[#FF8555] text-white px-6 py-3 rounded-lg font-bold transition-colors">
        Back to Home
      </Link>
    </div>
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
      { path: "info/:slug", Component: InfoPage },

      { path: "checkout", element: <RequireAuth><CheckoutPage /></RequireAuth> },
      { path: "order-confirmation", element: <RequireAuth><OrderConfirmationPage /></RequireAuth> },
      { path: "orders", element: <RequireAuth><OrdersPage /></RequireAuth> },

      { path: "admin", element: <RequireAdmin><AdminDashboardPage /></RequireAdmin> },
      { path: "admin/products/new", element: <RequireAdmin><AdminProductFormPage /></RequireAdmin> },
      { path: "admin/products/:id/edit", element: <RequireAdmin><AdminProductFormPage /></RequireAdmin> },

      { path: "*", Component: NotFoundPage },
    ],
  },
]);
