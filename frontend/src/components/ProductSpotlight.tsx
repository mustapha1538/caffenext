import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Banknote, Check, ShoppingBag, Truck, Zap } from "lucide-react";
import { api } from "../services/api";
import type { Product } from "../types";
import { formatMad } from "../utils/money";
import { useCart } from "../context/cart-context";
import { useBuyNow } from "../hooks/useBuyNow";
import "../spotlight.css";

// Home page "Produit promotionnel": the product chosen in Admin > Promo
// (or the newest product when none is chosen).
export function ProductSpotlight() {
  const [product, setProduct] = useState<Product | null>(null);
  const [addError, setAddError] = useState("");
  const cart = useCart();
  const navigate = useNavigate();
  const { buyNow, buying, error } = useBuyNow();
  useEffect(() => {
    const controller = new AbortController();
    api<{ product: Product | null }>("/store/promo", {
      signal: controller.signal,
    })
      .then((data) => setProduct(data.product))
      .catch(() => setProduct(null));
    return () => controller.abort();
  }, []);
  if (!product) return null;
  const inStock = product.availableStock > 0;
  const productPage = `/products/${product.slug}`;
  // The "Article ajouté au panier" panel confirms the add, so no message is needed here.
  async function addToCart() {
    if (!product) return;
    if (product.hasVariants) return navigate(productPage);
    setAddError("");
    try {
      await cart.add(product.id, null, 1);
    } catch (error) {
      setAddError((error as Error).message);
    }
  }
  function buy() {
    if (!product) return;
    if (product.hasVariants) return navigate(productPage);
    void buyNow(product.id, null, 1);
  }
  return (
    <section className="ps-band" aria-labelledby="ps-title">
      <div className="wrap">
        <h2 className="ps-heading" id="ps-title">
          <span>Produit promotionnel</span>
        </h2>
        <article className="ps-card">
          <Link
            to={productPage}
            className="ps-image"
            aria-label={`Voir ${product.name}`}
          >
            <img
              src={product.images[0]?.url}
              alt={product.images[0]?.alt ?? product.name}
              loading="lazy"
            />
            <span className="ps-tag">Promo</span>
          </Link>
          <div className="ps-copy">
            <small className="ps-brand">{product.brand || "MACHINEXT"}</small>
            <h3 className="ps-name">
              <Link to={productPage}>{product.name}</Link>
            </h3>
            {product.shortDescription && (
              <p className="ps-text">{product.shortDescription}</p>
            )}
            <strong className="ps-price">
              {product.hasVariants ? "À partir de " : ""}
              {formatMad(product.displayPriceCentimes)}
            </strong>
            <ul className="ps-points">
              {inStock && (
                <li>
                  <Check size={15} aria-hidden="true" />
                  En stock
                </li>
              )}
              <li>
                <Truck size={15} aria-hidden="true" />
                Livraison partout au Maroc
              </li>
              <li>
                <Banknote size={15} aria-hidden="true" />
                Paiement à la livraison
              </li>
            </ul>
            {inStock ? (
              <div className="ps-actions">
                <button
                  type="button"
                  className="ps-button ps-buy"
                  onClick={buy}
                  disabled={buying || cart.busy}
                >
                  <Zap size={17} aria-hidden="true" />
                  {buying ? "Un instant…" : "Acheter maintenant"}
                </button>
                <button
                  type="button"
                  className="ps-button ps-add"
                  onClick={() => void addToCart()}
                  disabled={buying || cart.busy}
                >
                  <ShoppingBag size={17} aria-hidden="true" />
                  Ajouter au panier
                </button>
              </div>
            ) : (
              <p className="ps-out">Bientôt de retour en stock.</p>
            )}
            {(error || addError) && (
              <p className="form-error" role="alert">
                {error || addError}
              </p>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
