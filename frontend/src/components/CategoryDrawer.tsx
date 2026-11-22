import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronLeft, ChevronRight, ShoppingBag, X } from "lucide-react";
import { Brand } from "./Brand";
import { categories } from "../data/categories";

// Phone menu: slides in from the left with the rayons. A rayon that has
// subcategories opens a second panel that slides in from the right.
export function CategoryDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const location = useLocation();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const activeGroup = new URLSearchParams(location.search).get("group");
  const sub = categories.find((category) => category.key === openKey);

  // Close when the page changes.
  useEffect(() => {
    onClose();
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!open) {
      const timer = window.setTimeout(() => setOpenKey(null), 300);
      return () => window.clearTimeout(timer);
    }
    closeButton.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      className={`drawer ${open ? "is-open" : ""}`}
      aria-hidden={!open}
      inert={!open}
    >
      <div className="drawer-backdrop" onClick={onClose} />
      <aside
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Nos rayons"
        onClick={(event) => {
          // A tap on any link closes the menu, even when it is the page already open.
          if ((event.target as HTMLElement).closest("a")) onClose();
        }}
      >
        <div className="drawer-head">
          <Brand />
          <button
            ref={closeButton}
            className="drawer-close"
            aria-label="Fermer le menu"
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </div>
        <div className={`drawer-track ${sub ? "show-sub" : ""}`}>
          <section className="drawer-pane" aria-hidden={Boolean(sub)}>
            <p className="drawer-label">Nos rayons</p>
            <ul className="drawer-list">
              {categories.map((category) => {
                const Icon = category.icon;
                const hasChildren = category.children.length > 0;
                return (
                  <li
                    key={category.key}
                    className={activeGroup === category.key ? "is-active" : ""}
                  >
                    <Link
                      to={`/shop?group=${category.key}`}
                      className="drawer-link"
                    >
                      <Icon size={20} strokeWidth={1.6} />
                      <span>{category.short}</span>
                    </Link>
                    {hasChildren && (
                      <button
                        className="drawer-more"
                        aria-label={`Voir les sous-rayons de ${category.short}`}
                        onClick={() => setOpenKey(category.key)}
                      >
                        <ChevronRight size={20} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <Link to="/cart" className="drawer-cart">
              <ShoppingBag size={19} /> Votre panier
            </Link>
          </section>
          <section className="drawer-pane" aria-hidden={!sub}>
            {sub && (
              <>
                <button className="drawer-back" onClick={() => setOpenKey(null)}>
                  <ChevronLeft size={20} /> Retour
                </button>
                <p className="drawer-label">{sub.short}</p>
                <ul className="drawer-list">
                  <li>
                    <Link
                      to={`/shop?group=${sub.key}`}
                      className="drawer-link drawer-all"
                    >
                      <span>Tout voir</span>
                    </Link>
                  </li>
                  {sub.children.map((child) => (
                    <li key={child.to}>
                      <Link to={child.to} className="drawer-link">
                        <span>{child.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
