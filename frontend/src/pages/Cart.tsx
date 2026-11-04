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
            {formatMad(item.unitPriceCentimes)} each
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
              aria-label={`Decrease quantity of ${item.name}`}
              onClick={() => void update(item.quantity - 1)}
              disabled={cart.busy || item.quantity <= 1}
            >
              <Minus size={14} />
            </button>
            <input
              aria-label={`Quantity for ${item.name}`}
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
              aria-label={`Increase quantity of ${item.name}`}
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
            aria-label={`Remove ${item.name} from cart`}
            onClick={() => cart.remove(item.productId, item.variantId)}
            disabled={cart.busy}
          >
            <Trash2 size={14} />
            Remove
          </button>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <strong className="cart-line-total">
        {item.issue ? "Unavailable" : formatMad(item.lineTotalCentimes)}
      </strong>
    </article>
  );
}
export function Cart() {
  const cart = useCart();
  const [notice, setNotice] = useState("");
  return (
    <section className="wrap cart-page">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <ArrowRight size={12} />
        <span>Shopping cart</span>
      </div>
      <div className="cart-page-heading">
        <div>
          <span className="eyebrow">
            A LITTLE CLOSER TO YOUR NEXT GREAT CUP
          </span>
          <h1>Your coffee corner.</h1>
          <p>
            {cart.lines.length
              ? `${cart.lines.reduce((sum, line) => sum + line.quantity, 0)} items, saved in this browser.`
              : "A few good essentials make all the difference."}
          </p>
        </div>
        <Link className="text-link" to="/shop">
          Continue shopping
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
          <h2>Your next ritual is waiting.</h2>
          <p>
            Your cart is empty. Explore the collection and find something that
            feels like you.
          </p>
          <Link to="/shop" className="button button-brown">
            Find your next essential
            <ArrowRight size={17} />
          </Link>
        </div>
      ) : cart.error ? (
        <div className="empty-state" role="alert">
          <h2>We couldn’t check your cart.</h2>
          <p>{cart.error} Your saved items are still here.</p>
          <button className="button button-brown" onClick={cart.refresh}>
            <RefreshCw size={16} />
            Check again
          </button>
          <div className="unverified-cart-items">
            {cart.lines.map((line) => (
              <button
                className="text-link"
                key={lineKey(line)}
                onClick={() => {
                  cart.remove(line.productId, line.variantId);
                  setNotice("Item removed from your saved cart.");
                }}
              >
                Remove saved item ({line.quantity} units)
                <Trash2 size={13} />
              </button>
            ))}
          </div>
        </div>
      ) : cart.loading || !cart.quote ? (
        <div className="page-status" role="status">
          <span className="spinner" />
          Checking current prices and stock…
        </div>
      ) : (
        <div className="cart-grid">
          <div className="cart-items">
            {cart.quote.items.map((item) => (
              <CartItem key={lineKey(item)} item={item} />
            ))}
            <div className="cart-recheck">
              <span>Prices and stock checked against the store.</span>
              <button
                className="text-link"
                onClick={cart.refresh}
                disabled={cart.busy}
              >
                <RefreshCw size={14} />
                Check again
              </button>
            </div>
          </div>
          <aside className="cart-summary">
            <span className="eyebrow">YOUR RITUAL, IN THE MAKING</span>
            <h2>Cart summary</h2>
            <div className="cart-summary-row">
              <span>
                {cart.quote.hasIssues
                  ? "Available items subtotal"
                  : "Items subtotal"}
              </span>
              <strong>{formatMad(cart.quote.subtotalCentimes)}</strong>
            </div>
            {cart.quote.hasIssues && (
              <p className="cart-summary-warning">
                Unavailable items are excluded. Please update quantities or
                remove them.
              </p>
            )}
            <p className="cart-shipping-note">Shipping is not included.</p>
            <div className="checkout-status">
              <ShoppingBag size={22} />
              <h3>Checkout is being prepared.</h3>
              <p>
                You can save your selection and return to it later. No order has
                been placed.
              </p>
            </div>
            <Link to="/shop" className="button button-outline">
              Keep exploring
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
