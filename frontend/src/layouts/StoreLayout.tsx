import { useState, type FormEvent } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  ArrowUpRight,
  Search,
  UserRound,
  Menu,
  X,
  Coffee,
  MapPin,
  Banknote,
  ShoppingBag,
} from "lucide-react";
import { Brand } from "../components/Brand";
import { categories } from "../data/categories";
import { useAuth } from "../context/auth";
import { useCart } from "../context/cart-context";
export function StoreLayout() {
  const { user } = useAuth();
  const { lines } = useCart();
  const cartCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  function search(event: FormEvent) {
    event.preventDefault();
    navigate(
      `/shop${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`,
    );
    setMenuOpen(false);
  }
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="announcement">
        <span>
          <MapPin size={13} /> MADE FOR COFFEE MOMENTS IN MOROCCO
        </span>
        <span>
          English <span className="announcement-separator">/</span> MAD
        </span>
      </div>
      <header className="header">
        <div className="header-main wrap">
          <Brand />
          <form role="search" onSubmit={search} className="search-form">
            <Search size={20} />
            <input
              aria-label="Search products"
              placeholder="Find your next coffee essential…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button aria-label="Submit search" type="submit">
              <ArrowUpRight size={20} />
            </button>
          </form>
          <Link
            to={user ? "/account" : "/login"}
            className="account-link"
            aria-label={user ? "Your account" : "Sign in or register"}
          >
            <UserRound size={23} />
            <span>
              <small>{user ? "Welcome back" : "Your coffee corner"}</small>
              {user ? user.name.split(" ")[0] : "Sign in / Register"}
            </span>
          </Link>
          <button
            className="menu-toggle icon-button"
            data-menu-toggle
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
          <Link
            to="/cart"
            className="header-cart"
            aria-label={`Shopping cart, ${cartCount} items`}
          >
            <ShoppingBag size={23} />
            <span className="cart-count">{cartCount}</span>
            <span className="header-cart-label">Cart</span>
          </Link>
        </div>
        <div className={`nav-shell ${menuOpen ? "is-open" : ""}`}>
          <nav className="main-nav wrap" aria-label="Main navigation">
            <NavLink
              to="/shop"
              end
              className={() =>
                location.pathname === "/shop" && !location.search
                  ? "selected"
                  : ""
              }
              onClick={() => setMenuOpen(false)}
            >
              Shop all <ArrowUpRight size={14} />
            </NavLink>
            {categories.map((category) => (
              <Link
                key={category.key}
                className={
                  new URLSearchParams(location.search).get("group") ===
                  category.key
                    ? "selected"
                    : ""
                }
                to={`/shop?group=${category.key}`}
                onClick={() => setMenuOpen(false)}
              >
                {category.short}
              </Link>
            ))}
            <span className="nav-note">
              <Coffee size={15} /> A little more coffee. A little more you.
            </span>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="footer">
        <div className="wrap footer-top">
          <div>
            <Brand light />
            <p>
              Better tools. Favourite flavours.
              <br />A coffee ritual that feels like you.
            </p>
          </div>
          <div>
            <h3>Find your next</h3>
            {categories.slice(0, 3).map((category) => (
              <Link key={category.key} to={`/shop?group=${category.key}`}>
                {category.short}
                <ArrowUpRight size={13} />
              </Link>
            ))}
          </div>
          <div>
            <h3>Your coffee corner</h3>
            <Link to="/account">
              My account
              <ArrowUpRight size={13} />
            </Link>
            <Link to="/login">
              Sign in
              <ArrowUpRight size={13} />
            </Link>
            <Link to="/about">
              About CAFFENEXT
              <ArrowUpRight size={13} />
            </Link>
          </div>
          <div className="footer-note">
            <Banknote size={27} />
            <h3>Pay when it arrives.</h3>
            <p>
              Cash on delivery is our selected payment method. Checkout is being
              prepared.
            </p>
          </div>
        </div>
        <div className="wrap footer-bottom">
          <span>© {new Date().getFullYear()} CAFFENEXT</span>
          <span>Morocco · English · MAD</span>
          <span>Make every cup yours.</span>
        </div>
      </footer>
    </>
  );
}
