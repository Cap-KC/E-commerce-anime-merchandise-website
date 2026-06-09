import { createBrowserRouter } from "react-router";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { HomePage } from "./pages/HomePage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { Outlet } from "react-router";

function Root() {
  return (
    <div className="min-h-screen bg-[#0B0C10]">
      <Navbar />
      <Outlet />
      <Footer />
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, Component: HomePage },
      { path: "product/:id", Component: ProductDetailPage },
    ],
  },
]);
