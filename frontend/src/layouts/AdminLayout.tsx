import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  Users,
  Images,
  BadgePercent,
  ShoppingBag,
  Settings,
  Menu,
  X,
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
  { to: "/admin/settings", label: "Paramètres", icon: Settings, end: false },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  // On phones the sidebar becomes a slide-in drawer, opened from the top bar.
  const [menuOpen, setMenuOpen] = useState(false);
  // Close the drawer when moving to another page.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);
  // While the drawer is open: lock background scroll and close on Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);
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
    <div className={`admin-shell ${menuOpen ? "is-menu-open" : ""}`}>
      <div className="admin-topbar">
        <button
          type="button"
          className="admin-burger"
          aria-label="Ouvrir le menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        >
          <Menu size={24} />
        </button>
        <NavLink
          to="/admin"
          className="admin-topbar-logo"
          aria-label="Tableau de bord"
        >
          machi<span>next</span>
          <i>.</i>
        </NavLink>
      </div>
      <button
        type="button"
        className="admin-overlay"
        aria-label="Fermer le menu"
        tabIndex={menuOpen ? 0 : -1}
        onClick={() => setMenuOpen(false)}
      />
      <aside className="admin-sidebar">
        <div className="admin-sidebar-head">
          <NavLink to="/admin" className="admin-logo" aria-label="Tableau de bord">
            machi<span>next</span>
            <i>.</i>
            <small>Administration</small>
          </NavLink>
          <button
            type="button"
            className="admin-drawer-close"
            aria-label="Fermer le menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={22} />
          </button>
        </div>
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
