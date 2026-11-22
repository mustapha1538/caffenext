import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, X } from "lucide-react";
import { useCart } from "../context/cart-context";
import { useDeliveryConfig } from "./StoreSections";
import { formatMad, formatMadShort } from "../utils/money";
import "../added-panel.css";

// Panel that slides in from the right after "Ajouter au panier":
// the product just added, how far the cart is from free delivery, and the next steps.
export function AddedToCartPanel() {
  const { justAdded, closeJustAdded } = useCart();
  const { freeShippingFromCentimes: freeFrom } = useDeliveryConfig();
  const location = useLocation();
  const closeButton = useRef<HTMLButtonElement>(null);
  const open = Boolean(justAdded);

  // Close when the customer goes to another page.
  const firstPath = useRef(location.key);
  useEffect(() => {
    if (firstPath.current !== location.key) closeJustAdded();
    firstPath.current = location.key;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeJustAdded();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeJustAdded]);

  if (!justAdded) return null;
  const { item, added, subtotalCentimes, count } = justAdded;
  const missing = freeFrom ? Math.max(0, freeFrom - subtotalCentimes) : null;
  const progress = freeFrom ? Math.min(100, (subtotalCentimes / freeFrom) * 100) : 0;

  return (
    <div className="added-layer">
      <button
        type="button"
        className="added-backdrop"
        aria-label="Fermer"
        tabIndex={-1}
        onClick={closeJustAdded}
      />
      <aside
        className="added-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="added-title"
      >
        <div className="added-head">
          <p id="added-title">
            <Check size={18} aria-hidden="true" />
            Article ajouté au panier
          </p>
          <button
            ref={closeButton}
            type="button"
            className="added-close"
            aria-label="Fermer"
            onClick={closeJustAdded}
          >
            <X size={24} />
          </button>
        </div>

        <div className="added-item">
          {item.image && <img src={item.image.url} alt={item.image.alt} />}
          <div>
            <strong>{item.name}</strong>
            {item.variantName && <span>{item.variantName}</span>}
            <span>
              {added > 1 ? `${added} × ` : ""}
              {formatMad(item.unitPriceCentimes)}
            </span>
          </div>
        </div>

        {missing !== null && (
          <div className="added-delivery">
            <p>
              {missing === 0 ? (
                <>🎉 Félicitations ! La livraison est gratuite !</>
              ) : (
                <>
                  Plus que <strong>{formatMad(missing)}</strong> pour profiter
                  de la livraison gratuite (dès {formatMadShort(freeFrom!)}).
                </>
              )}
            </p>
            <div
              className="added-bar"
              role="progressbar"
              aria-label="Progression vers la livraison gratuite"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <div className="added-actions">
          <Link className="added-cart" to="/cart">
            Voir le panier ({count})
          </Link>
          <Link className="added-checkout" to="/checkout">
            Passez ma commande
          </Link>
          <button type="button" className="added-continue" onClick={closeJustAdded}>
            Continuer mes achats
          </button>
        </div>
      </aside>
    </div>
  );
}
