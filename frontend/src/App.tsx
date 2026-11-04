import { useEffect } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { StoreLayout } from "./layouts/StoreLayout";
import { Home } from "./pages/Home";
import { Shop } from "./pages/Shop";
import { Auth } from "./pages/Auth";
import { Account } from "./pages/Account";
import { About } from "./pages/About";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AdminProducts } from "./pages/AdminProducts";
import { AdminProductEditor } from "./pages/AdminProductEditor";
import { ProductDetails } from "./pages/ProductDetails";
import { Cart } from "./pages/Cart";
export function App() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
    const titles: Record<string, string> = {
      "/": "Make every cup yours.",
      "/shop": "Shop coffee essentials",
      "/login": "Sign in",
      "/register": "Create account",
      "/admin": "Administrator workspace",
      "/about": "Our story",
      "/account": "Your account",
      "/cart": "Shopping cart",
    };
    const title = location.pathname.startsWith("/admin/products")
      ? "Manage products"
      : location.pathname.startsWith("/products/")
        ? "Product details"
        : (titles[location.pathname] ?? "Page not found");
    document.title = `${title} — CAFFENEXT`;
  }, [location.pathname, location.search]);
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="products/:slug" element={<ProductDetails />} />
        <Route path="cart" element={<Cart />} />
        <Route path="login" element={<Auth key="login" mode="login" />} />
        <Route
          path="register"
          element={<Auth key="register" mode="register" />}
        />
        <Route path="about" element={<About />} />
        <Route element={<ProtectedRoute />}>
          <Route path="account" element={<Account key="account" />} />
          <Route path="admin" element={<Account key="admin" admin />} />
          <Route path="admin/products" element={<AdminProducts />} />
          <Route
            path="admin/products/new"
            element={<AdminProductEditor key="new-product" />}
          />
          <Route
            path="admin/products/:id/edit"
            element={<AdminProductEditor key="edit-product" />}
          />
        </Route>
        <Route
          path="*"
          element={
            <section className="page-status">
              <span className="eyebrow">
                404 / A LITTLE OFF THE BEATEN PATH
              </span>
              <h1>This cup is empty.</h1>
              <p>We couldn’t find that page.</p>
              <Link to="/" className="button button-brown">
                Back to the good stuff
              </Link>
            </section>
          }
        />
      </Route>
    </Routes>
  );
}
