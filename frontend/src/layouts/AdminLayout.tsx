import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  Users,
  Images,
  BadgePercent,
  ShoppingBag,
} from "lucide-react";
import { useAuth } from "../context/auth";
import { AdminGate } from "../components/AdminGate";
import "../admin.css";

// Administrator area: its own simple layout, without the shop header and footer.
const links = [
  { to: "/admin", label: "Tableau de bord", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Commandes", icon: ShoppingBag, end: false },
  { to: "/admin/products", label: "Produits", icon: Package, end: false },
  { to: "/admin/customers", label: "Clients", icon: Users, end: false },
  { to: "/admin/promo", label: "Promo", icon: BadgePercent, end: false },
  { to: "/admin/banners", label: "Bannières", icon: Images, end: false },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <NavLink
          to="/admin"
          className="admin-logo"
          aria-label="Tableau de bord"
        >
          machi<span>next</span>
          <i>.</i>
          <small>Administration</small>
        </NavLink>
        <nav aria-label="Administration">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              <link.icon size={20} />
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="admin-sidebar-footer">
          <a href="/" target="_blank" rel="noopener">
            <ExternalLink size={18} />
            <span>Voir la boutique</span>
          </a>
          <div className="admin-user">
            <span className="admin-avatar" aria-hidden="true">
              {user?.name.charAt(0).toUpperCase()}
            </span>
            <span className="admin-user-name">{user?.name}</span>
            <button
              type="button"
              onClick={() => void signOut()}
              disabled={busy}
              aria-label="Se déconnecter"
              title="Se déconnecter"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
      <main className="admin-main" id="main">
        <AdminGate>
          <Outlet />
        </AdminGate>
      </main>
    </div>
  );
}
