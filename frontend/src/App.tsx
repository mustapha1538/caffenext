import { useEffect } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { StoreLayout } from "./layouts/StoreLayout";
import { useScrollMemory } from "./hooks/useScrollMemory";
import { Home } from "./pages/Home";
import { Shop } from "./pages/Shop";
import { Auth } from "./pages/Auth";
import { About } from "./pages/About";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AdminProducts } from "./pages/AdminProducts";
import { AdminProductEditor } from "./pages/AdminProductEditor";
import { ProductDetails } from "./pages/ProductDetails";
import { Cart } from "./pages/Cart";
import { Checkout } from "./pages/Checkout";
import { Orders, CustomerOrder } from "./pages/Orders";
// Customers shop and order as guests. Only administrators sign in (at /login).
import { AdminOrder } from "./pages/AdminOrder";
import { AdminLayout } from "./layouts/AdminLayout";
import { AdminDashboard } from "./pages/AdminDashboard";
import { AdminCustomers } from "./pages/AdminCustomers";
import { AdminBanners } from "./pages/AdminBanners";
import { AdminPromo } from "./pages/AdminPromo";
import { AdminSettings } from "./pages/AdminSettings";
export function App() {
  const location = useLocation();
  useScrollMemory();
  useEffect(() => {
    const titles: Record<string, string> = {
      "/": "Chaque tasse, à votre goût.",
      "/shop": "La boutique",
      "/login": "Connexion administrateur",
      "/admin/login": "Connexion administrateur",
      "/admin": "Espace administrateur",
      "/about": "Notre histoire",
      "/cart": "Votre panier",
      "/checkout": "Finaliser la commande",
      "/admin/customers": "Clients",
      "/admin/banners": "Bannières",
      "/admin/promo": "Promo",
      "/admin/settings": "Paramètres",
    };
    const title = location.pathname.startsWith("/admin/products")
      ? "Gérer les produits"
      : location.pathname.startsWith("/admin/orders")
        ? "Gérer les commandes"
        : location.pathname.startsWith("/orders/")
          ? "Détails de la commande"
          : location.pathname.startsWith("/products/")
            ? "Fiche produit"
            : (titles[location.pathname] ?? "Page introuvable");
    document.title = `${title} — MACHINEXT`;
  }, [location.pathname, location.search]);
  return (
    <Routes>
      <Route path="login" element={<Auth />} />
      <Route path="admin/login" element={<Auth />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route path="admin" element={<AdminDashboard />} />
          <Route path="admin/orders" element={<Orders admin />} />
          <Route path="admin/orders/:id" element={<AdminOrder />} />
          <Route path="admin/customers" element={<AdminCustomers />} />
          <Route path="admin/banners" element={<AdminBanners />} />
          <Route path="admin/promo" element={<AdminPromo />} />
          <Route path="admin/settings" element={<AdminSettings />} />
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
      </Route>
      <Route element={<StoreLayout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="products/:slug" element={<ProductDetails />} />
        <Route path="cart" element={<Cart />} />
        <Route path="register" element={<Navigate to="/" replace />} />
        <Route path="account" element={<Navigate to="/admin" replace />} />
        <Route
          path="account/orders"
          element={<Navigate to="/" replace />}
        />
        <Route path="about" element={<About />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="orders/:id" element={<CustomerOrder />} />
        <Route
          path="*"
          element={
            <section className="page-status">
              <span className="eyebrow">404 / PAGE INTROUVABLE</span>
              <h1>Cette page n’existe pas.</h1>
              <p>
                Nous n’avons pas trouvé cette page. Elle a peut-être été
                déplacée.
              </p>
              <Link to="/" className="button button-brown">
                Retour à l’accueil
              </Link>
            </section>
          }
        />
      </Route>
    </Routes>
  );
}
