import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useCart } from "../context/cart-context";
import { api, ApiError } from "../services/api";
import { formatMad } from "../utils/money";
import {
  cartFingerprint,
  checkoutAttempt,
  clearCheckoutAttempt,
  validMoroccanPhone,
} from "../utils/checkout";
import type {
  CheckoutQuote,
  ShippingAddress,
  OrderDetails,
} from "../types/orders";
import "../checkout.css";

// Short, phone-first checkout: name, phone, address, city (email and notes optional),
// and an editable order summary with the "Passez ma commande" button under the total.
export function Checkout() {
  const cart = useCart();
  const navigate = useNavigate();
  const finished = useRef(false);
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const attempt = useRef("");
  const [shipping, setShipping] = useState<ShippingAddress>({
    name: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    postalCode: "",
    country: "MA",
  });
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [contactEmail, setContactEmail] = useState("");
  const fingerprint = cartFingerprint(cart.lines);
  function complete(order: OrderDetails) {
    finished.current = true;
    cart.consumeOrder(order.id, order.items);
    clearCheckoutAttempt(attempt.current);
    navigate(`/orders/${order.id}?confirmed=1`, { replace: true });
  }
  useEffect(() => {
    if (finished.current) return;
    const controller = new AbortController();
    // Keep showing the previous totals while the new ones load (no flicker when changing quantities).
    setLoading(true);
    setError("");
    if (!cart.lines.length) {
      setLoading(false);
      return () => controller.abort();
    }
    attempt.current = checkoutAttempt("guest", cart.lines);
    async function load() {
      try {
        try {
          const previous = await api<{ order: OrderDetails }>(
            `/orders/by-attempt/${attempt.current}`,
            { signal: controller.signal },
          );
          if (!controller.signal.aborted) complete(previous.order);
          return;
        } catch (error) {
          if (!(error instanceof ApiError && error.status === 404)) throw error;
        }
        const current = await api<CheckoutQuote>("/checkout/quote", {
          method: "POST",
          body: { items: cart.lines },
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setQuote(current);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setQuote(null);
          setError((error as Error).message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [fingerprint, reload]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!quote || busy || loading) return;
    setError("");
    if (!validMoroccanPhone(shipping.phone)) {
      setError(
        "Indiquez un numéro marocain valide commençant par 05, 06, 07, 08 ou +212.",
      );
      return;
    }
    if (Date.now() > quote.expiresAt) {
      setReload((value) => value + 1);
      setError("Les prix ont été mis à jour. Vérifiez le total puis validez.");
      return;
    }
    setBusy(true);
    try {
      const response = await api<{ order: OrderDetails }>("/checkout/orders", {
        method: "POST",
        body: {
          items: cart.lines,
          idempotencyKey: attempt.current,
          quoteToken: quote.quoteToken,
          shippingAddress: shipping,
          contactEmail: contactEmail.trim(),
          notes,
        },
      });
      complete(response.order);
    } catch (error) {
      setError((error as Error).message);
      setReload((value) => value + 1);
    } finally {
      setBusy(false);
    }
  }
  async function changeQuantity(
    productId: string,
    variantId: string | null,
    quantity: number,
  ) {
    setError("");
    try {
      if (quantity < 1) cart.remove(productId, variantId);
      else await cart.update(productId, variantId, quantity);
    } catch (error) {
      setError((error as Error).message);
    }
  }
  const field = (name: keyof ShippingAddress, value: string) =>
    setShipping((previous) => ({ ...previous, [name]: value }));
  if (!cart.lines.length && !finished.current)
    return (
      <section className="page-status">
        <h1>Votre panier est vide.</h1>
        <Link className="button button-brown" to="/">
          Retour à l’accueil
          <ArrowRight size={17} />
        </Link>
      </section>
    );
  const canSubmit = Boolean(quote) && !loading && !busy && !cart.busy;
  const buttonText = busy ? "Envoi de votre commande…" : "Passez ma commande";
  return (
    <section className="wrap co-page">
      <Link className="co-back" to="/cart">
        <ArrowLeft size={16} />
        Retour au panier
      </Link>
      <h1 className="co-title">Vos coordonnées.</h1>
      {error && (
        <div className="co-alert" role="alert">
          <p>{error}</p>
          <button
            type="button"
            disabled={busy || loading}
            onClick={() => setReload((value) => value + 1)}
          >
            <RefreshCw size={14} />
            Vérifier à nouveau
          </button>
        </div>
      )}
      <form id="checkout-form" onSubmit={submit}>
        <fieldset disabled={busy} className="co-grid">
          <div className="co-card co-fields">
            <label className="co-field">
              <span>Nom et prénom</span>
              <input
                value={shipping.name}
                onChange={(event) => field("name", event.target.value)}
                required
                maxLength={100}
                autoComplete="shipping name"
                enterKeyHint="next"
              />
            </label>
            <label className="co-field">
              <span>Téléphone</span>
              <input
                type="tel"
                inputMode="tel"
                value={shipping.phone}
                onChange={(event) => field("phone", event.target.value)}
                required
                maxLength={40}
                autoComplete="shipping tel"
                placeholder="06 12 34 56 78"
                enterKeyHint="next"
              />
            </label>
            <label className="co-field co-wide">
              <span>Adresse</span>
              <input
                value={shipping.addressLine1}
                onChange={(event) => field("addressLine1", event.target.value)}
                required
                minLength={5}
                maxLength={200}
                autoComplete="shipping street-address"
                placeholder="Rue, numéro, quartier"
                enterKeyHint="next"
              />
            </label>
            <label className="co-field">
              <span>Ville</span>
              <input
                value={shipping.city}
                onChange={(event) => field("city", event.target.value)}
                required
                minLength={2}
                maxLength={100}
                autoComplete="shipping address-level2"
                enterKeyHint="next"
              />
            </label>
            <label className="co-field">
              <span>
                E-mail <em>(facultatif)</em>
              </span>
              <input
                type="email"
                inputMode="email"
                value={contactEmail}
                onChange={(event) => setContactEmail(event.target.value)}
                maxLength={254}
                autoComplete="email"
                enterKeyHint="done"
              />
            </label>
            {showNotes ? (
              <label className="co-field co-wide">
                <span>
                  Instructions pour le livreur <em>(facultatif)</em>
                </span>
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  maxLength={1000}
                  rows={2}
                  placeholder="Un repère, un étage…"
                  autoFocus
                />
              </label>
            ) : (
              <button
                type="button"
                className="co-add-note co-wide"
                onClick={() => setShowNotes(true)}
              >
                <Plus size={16} /> Ajouter une instruction pour le livreur
              </button>
            )}
          </div>
          <aside className="co-card co-summary">
            <h2>Votre commande</h2>
            {quote ? (
              <>
                <ul className="co-items">
                  {quote.items.map((item) => {
                    const max = Math.min(99, item.stockQuantity);
                    return (
                      <li key={`${item.productId}:${item.variantId}`}>
                        <img
                          src={item.image?.url}
                          alt={item.image?.alt || item.name}
                        />
                        <div className="co-item-info">
                          <strong>{item.name}</strong>
                          {item.variantName && (
                            <small>{item.variantName}</small>
                          )}
                          <div className="co-qty">
                            <button
                              type="button"
                              aria-label={
                                item.quantity <= 1
                                  ? `Retirer ${item.name}`
                                  : `Diminuer la quantité de ${item.name}`
                              }
                              onClick={() =>
                                void changeQuantity(
                                  item.productId,
                                  item.variantId,
                                  item.quantity - 1,
                                )
                              }
                              disabled={cart.busy}
                            >
                              {item.quantity <= 1 ? (
                                <Trash2 size={15} />
                              ) : (
                                <Minus size={15} />
                              )}
                            </button>
                            <span aria-live="polite">{item.quantity}</span>
                            <button
                              type="button"
                              aria-label={`Augmenter la quantité de ${item.name}`}
                              onClick={() =>
                                void changeQuantity(
                                  item.productId,
                                  item.variantId,
                                  item.quantity + 1,
                                )
                              }
                              disabled={cart.busy || item.quantity >= max}
                            >
                              <Plus size={15} />
                            </button>
                          </div>
                        </div>
                        <span className="co-line-total">
                          {formatMad(item.lineTotalCentimes)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <dl className={`co-totals ${loading ? "is-updating" : ""}`}>
                  <div>
                    <dt>Sous-total</dt>
                    <dd>{formatMad(quote.subtotalCentimes)}</dd>
                  </div>
                  <div>
                    <dt>Livraison</dt>
                    <dd className={quote.shippingFeeCentimes ? "" : "co-free"}>
                      {quote.shippingFeeCentimes === 0
                        ? "Gratuite"
                        : formatMad(quote.shippingFeeCentimes)}
                    </dd>
                  </div>
                  <div className="co-grand">
                    <dt>Total</dt>
                    <dd>{formatMad(quote.totalCentimes)}</dd>
                  </div>
                </dl>
              </>
            ) : loading ? (
              <div className="co-loading" role="status">
                <span className="spinner" /> Calcul du total…
              </div>
            ) : (
              <p className="co-muted">
                Vérifiez à nouveau votre commande pour continuer.
              </p>
            )}
            <button
              type="submit"
              className="co-submit co-submit-inline"
              disabled={!canSubmit}
            >
              <ShieldCheck size={19} />
              {buttonText}
            </button>
          </aside>
        </fieldset>
      </form>
    </section>
  );
}
