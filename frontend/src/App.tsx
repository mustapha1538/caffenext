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
export function App() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
    document.title = `${location.pathname === "/" ? "Make every cup yours." : location.pathname === "/shop" ? "Shop coffee essentials" : location.pathname === "/login" ? "Sign in" : location.pathname === "/register" ? "Create account" : location.pathname === "/admin" ? "Administrator workspace" : location.pathname === "/about" ? "Our story" : "Your account"} — CAFFENEXT`;
  }, [location.pathname, location.search]);
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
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
