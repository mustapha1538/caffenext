import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, ShoppingBag, Zap } from "lucide-react";
import type { Product } from "../types";
import { formatMad } from "../utils/money";
import { useBuyNow } from "../hooks/useBuyNow";
import { useCart } from "../context/cart-context";

// One card style for every product on the site: image, name, price and two buttons.
// All cards have the same size, so the grid always lines up.
export function ProductCard({ product }: { product: Product }) {
  const { buyNow, buying, error: buyError } = useBuyNow();
  const cart = useCart();
  const [added, setAdded] = useState(false);
  const [addError, setAddError] = useState("");
  const page = `/products/${product.slug}`;
  const soldOut = product.availableStock === 0;
  async function addToCart() {
    setAddError("");
    try {
      await cart.add(product.id, null, 1);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 2500);
    } catch (error) {
      setAddError((error as Error).message);
    }
  }
  const error = buyError || addError;
  return (
    <article className="pcard">
      <Link
        className="pcard-image"
        to={page}
        aria-label={`Voir ${product.name}`}
      >
        <img
          src={product.images[0]?.url}
          alt={product.images[0]?.alt ?? product.name}
          loading="lazy"
        />
        {soldOut && <span className="pcard-badge">Épuisé</span>}
      </Link>
      <h3 className="pcard-title">
        <Link to={page} title={product.name}>
          {product.name}
        </Link>
      </h3>
      <strong className="pcard-price">
        {product.hasVariants ? "À partir de " : ""}
        {formatMad(product.displayPriceCentimes)}
      </strong>
      <div className="pcard-actions">
        {soldOut ? (
          <Link className="pcard-button pcard-muted" to={page}>
            Voir le produit
          </Link>
        ) : product.hasVariants ? (
          <Link className="pcard-button pcard-buy" to={page}>
            <Zap size={16} />
            Choisir une option
          </Link>
        ) : (
          <>
            <button
              type="button"
              className="pcard-button pcard-add"
              onClick={() => void addToCart()}
              disabled={cart.busy || buying}
            >
              {added ? <Check size={16} /> : <ShoppingBag size={16} />}
              {added ? "Ajouté" : "Ajouter au panier"}
            </button>
            <button
              type="button"
              className="pcard-button pcard-buy"
              onClick={() => void buyNow(product.id, null, 1)}
              disabled={cart.busy || buying}
            >
              <Zap size={16} />
              {buying ? "Un instant…" : "Acheter maintenant"}
            </button>
          </>
        )}
      </div>
      {error && (
        <small className="pcard-error" role="alert">
          {error}
        </small>
      )}
    </article>
  );
}
