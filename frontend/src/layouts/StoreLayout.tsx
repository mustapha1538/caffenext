import { useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  ArrowUpRight,
  Search,
  Menu,
  MapPin,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { Brand } from "../components/Brand";
import { CategoryDrawer } from "../components/CategoryDrawer";
import "../drawer.css";
import "../sticky-header.css";
import { WhatsAppButton } from "../components/WhatsAppButton";
import { AddedToCartPanel } from "../components/AddedToCartPanel";
import { SiteFooter } from "../components/SiteFooter";
import { categories } from "../data/categories";
import { useCart } from "../context/cart-context";
import { useDeliveryConfig } from "../components/StoreSections";
import { formatMadShort } from "../utils/money";
export function StoreLayout() {
  const { lines } = useCart();
  const freeFrom = useDeliveryConfig().freeShippingFromCentimes;
  const cartCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  // Phone: the search bar opens from the magnifying glass next to the cart.
  const [searchOpen, setSearchOpen] = useState(false);
  const mobileInput = useRef<HTMLInputElement>(null);
  // The header stays at the top while scrolling; once the page has moved it gets slimmer.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => setSearchOpen(false), [location.key]);
  useEffect(() => {
    if (searchOpen) mobileInput.current?.focus();
  }, [searchOpen]);
  function search(event: FormEvent) {
    event.preventDefault();
    // Nothing typed: nothing to search.
    if (!query.trim()) return;
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
    setMenuOpen(false);
  }
  const searchForm = (
    className: string,
    inputRef?: Ref<HTMLInputElement>,
  ) => (
    <form role="search" onSubmit={search} className={className}>
      <Search size={20} />
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        aria-label="Rechercher un produit"
        placeholder="Rechercher un produit (capsules, tasses, machine…)"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <button
        aria-label="Lancer la recherche"
        type="submit"
        disabled={!query.trim()}
      >
        <ArrowUpRight size={20} />
      </button>
    </form>
  );
  return (
    <>
      <a className="skip-link" href="#main">
        Aller au contenu
      </a>
      <div className="announcement">
        <span>
          <Truck size={14} />{" "}
          {freeFrom
            ? `LIVRAISON GRATUITE À PARTIR DE ${formatMadShort(freeFrom).toUpperCase()}`
            : "LIVRAISON PARTOUT AU MAROC"}
        </span>
        <span>
          Français <span className="announcement-separator">/</span> DH
        </span>
      </div>
      <header className={`header ${scrolled ? "is-scrolled" : ""}`}>
        <div className="header-main wrap">
          <Brand />
          {searchForm("search-form")}
          <div
            className="header-service"
            aria-label="Paiement à la livraison partout au Maroc"
          >
            <Truck size={22} strokeWidth={1.5} />
            <span>
              <small>Livraison partout au Maroc</small>
              Paiement à la livraison
            </span>
          </div>
          <button
            className="menu-toggle icon-button"
            data-menu-toggle
            aria-label="Ouvrir le menu des rayons"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Menu />
          </button>
          <button
            type="button"
            className="search-toggle icon-button"
            aria-label={searchOpen ? "Fermer la recherche" : "Rechercher un produit"}
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen(!searchOpen)}
          >
            {searchOpen ? <X size={23} /> : <Search size={23} />}
          </button>
          <Link
            to="/cart"
            className="header-cart"
            aria-label={`Panier, ${cartCount} article(s)`}
          >
            <ShoppingBag size={23} />
            <span className="cart-count">{cartCount}</span>
            <span className="header-cart-label">Panier</span>
          </Link>
        </div>
        {/* Phones: the search bar opens under the logo line when the magnifying glass is tapped. */}
        {searchOpen && (
          <div className="wrap mobile-search">
            {searchForm("search-form", mobileInput)}
          </div>
        )}
        <div className="nav-shell">
          <nav className="main-nav wrap" aria-label="Navigation principale">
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
              >
                {category.short}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <CategoryDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
      <WhatsAppButton />
      <AddedToCartPanel />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter />
    </>
  );
}
