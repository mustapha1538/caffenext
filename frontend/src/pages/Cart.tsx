import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ShoppingBag,
  ArrowRight,
  Minus,
  Plus,
  Trash2,
  Package,
  RefreshCw,
} from "lucide-react";
import { useCart } from "../context/cart-context";
import { lineKey } from "../utils/cart-storage";
import { formatMad } from "../utils/money";
import type { QuotedCartLine } from "../types/cart";
import {
  FreeDeliveryProgress,
  CategoryTiles,
  HowToOrder,
} from "../components/StoreSections";
import { Breadcrumbs } from "../components/Breadcrumbs";
function CartItem({ item }: { item: QuotedCartLine }) {
  const cart = useCart();
  const [draft, setDraft] = useState(String(item.quantity));
  const [error, setError] = useState("");
  useEffect(() => {
    setDraft(String(item.quantity));
  }, [item.quantity]);
  async function update(quantity: number) {
    setError("");
    if (quantity === item.quantity) {
      setDraft(String(item.quantity));
      return;
    }
    try {
      await cart.update(item.productId, item.variantId, quantity);
    } catch (error) {
      setError((error as Error).message);
      setDraft(String(item.quantity));
    }
  }
  return (
    <article className="cart-item">
      <div className="cart-item-image">
        {item.image ? (
          <img src={item.image.url} alt={item.image.alt || item.name} />
        ) : (
          <Package size={30} />
        )}
      </div>
      <div className="cart-item-info">
        <h2>
          {item.slug ? (
            <Link to={`/products/${item.slug}`}>{item.name}</Link>
          ) : (
            item.name
          )}
        </h2>
        {item.variantName && <p className="cart-variant">{item.variantName}</p>}
        {item.slug && (
          <p className="cart-unit-price">
            {formatMad(item.unitPriceCentimes)} l’unité
          </p>
        )}
        {item.issue && (
          <p className="cart-stock-issue" role="alert">
            {item.issue}
          </p>
        )}
        <div className="cart-item-controls">
          <div className="quantity-stepper">
            <button
              aria-label={`Diminuer la quantité de ${item.name}`}
              onClick={() => void update(item.quantity - 1)}
              disabled={cart.busy || item.quantity <= 1}
            >
              <Minus size={14} />
            </button>
            <input
              aria-label={`Quantité pour ${item.name}`}
              type="number"
              min={1}
              max={99}
              step={1}
              value={draft}
              disabled={cart.busy}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={() => void update(Number(draft))}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
              }}
            />
            <button
              aria-label={`Augmenter la quantité de ${item.name}`}
              onClick={() => void update(item.quantity + 1)}
              disabled={
                cart.busy ||
                item.quantity >= 99 ||
                item.quantity >= item.stockQuantity
              }
            >
              <Plus size={14} />
            </button>
          </div>
          <button
            className="cart-remove"
            aria-label={`Retirer ${item.name} du panier`}
            onClick={() => cart.remove(item.productId, item.variantId)}
            disabled={cart.busy}
          >
            <Trash2 size={14} />
            Retirer
          </button>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <strong className="cart-line-total">
        {item.issue ? "Indisponible" : formatMad(item.lineTotalCentimes)}
      </strong>
    </article>
  );
}
export function Cart() {
  const cart = useCart();
  const [notice, setNotice] = useState("");
  return (
    <section className="wrap cart-page">
      <Breadcrumbs
        items={[{ label: "Accueil", to: "/" }, { label: "Votre panier" }]}
      />
      <div className="cart-page-heading">
        <div>
          <span className="eyebrow">VOTRE SÉLECTION</span>
          <h1>Votre panier.</h1>
          <p>
            {cart.lines.length
              ? `${cart.lines.reduce((sum, line) => sum + line.quantity, 0)} article(s), enregistré(s) sur cet appareil.`
              : "Retrouvez ici les produits que vous avez choisis."}
          </p>
        </div>
        <Link className="text-link" to="/">
          Continuer mes achats
          <ArrowRight size={16} />
        </Link>
      </div>
      {cart.actionError && (
        <p className="form-error" role="alert">
          {cart.actionError}
        </p>
      )}
      {cart.storageWarning && (
        <p className="form-error" role="alert">
          {cart.storageWarning}
        </p>
      )}
      {!cart.lines.length ? (
        <div className="empty-state cart-empty">
          <ShoppingBag size={40} strokeWidth={1} />
          <h2>Votre panier est vide.</h2>
          <p>
            Vous n’avez encore rien ajouté. Parcourez la boutique et choisissez
            vos produits.
          </p>
          <Link to="/" className="button button-brown">
            Retour à l’accueil
            <ArrowRight size={17} />
          </Link>
        </div>
      ) : null}
      {!cart.lines.length && (
        <div className="cart-empty-extras">
          <div className="section-heading">
            <div>
              <span className="eyebrow">PAR OÙ COMMENCER</span>
              <h2>Parcourez nos rayons.</h2>
            </div>
          </div>
          <CategoryTiles />
          <HowToOrder />
        </div>
      )}
      {!cart.lines.length ? null : cart.error ? (
        <div className="empty-state" role="alert">
          <h2>Impossible de vérifier votre panier.</h2>
          <p>{cart.error} Vos articles sont toujours enregistrés.</p>
          <button className="button button-brown" onClick={cart.refresh}>
            <RefreshCw size={16} />
            Vérifier à nouveau
          </button>
          <div className="unverified-cart-items">
            {cart.lines.map((line) => (
              <button
                className="text-link"
                key={lineKey(line)}
                onClick={() => {
                  cart.remove(line.productId, line.variantId);
                  setNotice("Article retiré de votre panier.");
                }}
              >
                Retirer l’article ({line.quantity} unité(s))
                <Trash2 size={13} />
              </button>
            ))}
          </div>
        </div>
      ) : cart.loading || !cart.quote ? (
        <div className="page-status" role="status">
          <span className="spinner" />
          Vérification des prix et du stock…
        </div>
      ) : (
        <div className="cart-grid">
          <div className="cart-items">
            {cart.quote.items.map((item) => (
              <CartItem key={lineKey(item)} item={item} />
            ))}
            <div className="cart-recheck">
              <span>Prix et stock vérifiés.</span>
              <button
                className="text-link"
                onClick={cart.refresh}
                disabled={cart.busy}
              >
                <RefreshCw size={14} />
                Vérifier à nouveau
              </button>
            </div>
          </div>
          <aside className="cart-summary">
            <span className="eyebrow">RÉCAPITULATIF</span>
            <h2>Résumé du panier</h2>
            <div className="cart-summary-row">
              <span>
                {cart.quote.hasIssues
                  ? "Sous-total des articles disponibles"
                  : "Sous-total des articles"}
              </span>
              <strong>{formatMad(cart.quote.subtotalCentimes)}</strong>
            </div>
            {cart.quote.hasIssues && (
              <p className="cart-summary-warning">
                Les articles indisponibles ne sont pas comptés. Modifiez les
                quantités ou retirez-les.
              </p>
            )}
            <FreeDeliveryProgress subtotal={cart.quote.subtotalCentimes} />
            {!cart.quote.hasIssues && (
              <Link
                to="/checkout"
                className="button button-brown checkout-link"
              >
                Passer la commande
                <ArrowRight size={17} />
              </Link>
            )}
            <Link to="/" className="button button-outline">
              Continuer mes achats
              <ArrowRight size={16} />
            </Link>
          </aside>
        </div>
      )}
      {notice && (
        <p role="status" className="form-success">
          {notice}
        </p>
      )}
    </section>
  );
}
