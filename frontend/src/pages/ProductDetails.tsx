import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  ShoppingBag,
  Zap,
  Check,
  Package,
  RefreshCw,
} from "lucide-react";
import { api, ApiError } from "../services/api";
import { useCart } from "../context/cart-context";
import { formatMad } from "../utils/money";
import { lineKey } from "../utils/cart-storage";
import { ProductCard } from "../components/ProductCard";
import { useBuyNow } from "../hooks/useBuyNow";
import type { ProductDetails as ProductData, Product } from "../types";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { categories, groupOfKind } from "../data/categories";
export function ProductDetails() {
  const { slug } = useParams();
  const cart = useCart();
  const { buyNow, buying, error: buyError } = useBuyNow();
  const [data, setData] = useState<{
    product: ProductData;
    related: Product[];
  } | null>(null);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [reload, setReload] = useState(0);
  const [photo, setPhoto] = useState(0);
  const [variantId, setVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [actionError, setActionError] = useState("");
  const [added, setAdded] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError("");
    setNotFound(false);
    setAdded(false);
    setPhoto(0);
    setQuantity("1");
    setActionError("");
    api<{ product: ProductData; related: Product[] }>(
      `/catalog/products/${encodeURIComponent(slug ?? "")}`,
      { signal: controller.signal },
    )
      .then((result) => {
        setData(result);
        setVariantId(
          result.product.variants.find((variant) => variant.stockQuantity > 0)
            ?.id ??
            result.product.variants[0]?.id ??
            null,
        );
        document.title = `${result.product.name} — MACHINEXT`;
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setNotFound(error instanceof ApiError && error.status === 404);
          setError(error.message);
        }
      });
    return () => controller.abort();
  }, [slug, reload]);
  if (error)
    return (
      <section className="page-status" role="alert">
        <Package size={34} />
        <h1>
          {notFound
            ? "Ce produit n’est pas disponible."
            : "Impossible d’afficher ce produit."}
        </h1>
        <p>{error}</p>
        {!notFound && (
          <button
            className="button button-outline"
            onClick={() => setReload((value) => value + 1)}
          >
            <RefreshCw size={16} />
            Réessayer
          </button>
        )}
        <Link className="button button-brown" to="/">
          Retour à l’accueil
        </Link>
      </section>
    );
  if (!data)
    return (
      <div className="page-status" role="status">
        <span className="spinner" />
        Chargement du produit…
      </div>
    );
  const { product, related } = data;
  const variant = product.variants.find((variant) => variant.id === variantId);
  const regularPrice = variant?.priceCentimes ?? product.priceCentimes;
  const salePrice = variant
    ? variant.discountPriceCentimes
    : product.discountPriceCentimes;
  const stock = variant?.stockQuantity ?? product.stockQuantity;
  const inCart =
    cart.lines.find(
      (line) => lineKey(line) === lineKey({ productId: product.id, variantId }),
    )?.quantity ?? 0;
  const maxAdd = Math.max(0, Math.min(99 - inCart, stock - inCart));
  const specifications = [
    ...(product.weightGrams
      ? [{ name: "Poids", value: `${product.weightGrams} g` }]
      : []),
    ...(product.packQuantity
      ? [{ name: "Unités par paquet", value: String(product.packQuantity) }]
      : []),
    ...(product.roast
      ? [{ name: "Torréfaction", value: product.roast.replace("-", " ") }]
      : []),
    ...(product.origin ? [{ name: "Origine", value: product.origin }] : []),
    ...product.specifications,
    ...product.technicalDetails,
    ...(variant?.attributes ?? []),
  ];
  async function add(event: FormEvent) {
    event.preventDefault();
    setActionError("");
    setAdded(false);
    try {
      await cart.add(product.id, variantId, Number(quantity));
      setAdded(true);
      setQuantity("1");
    } catch (error) {
      setActionError((error as Error).message);
    }
  }
  const productGroup = categories.find(
    (category) => category.key === groupOfKind[product.kind],
  );
  return (
    <div className="wrap product-page">
      <Breadcrumbs
        items={[
          { label: "Accueil", to: "/" },
          ...(productGroup
            ? [{ label: productGroup.short, to: `/shop?group=${productGroup.key}` }]
            : []),
          { label: product.name },
        ]}
      />
      <div className="product-detail-grid">
        <section className="product-gallery" aria-label="Photos du produit">
          <div className="detail-main-image">
            {product.images[photo] && (
              <img
                src={product.images[photo].url}
                alt={product.images[photo].alt || product.name}
                fetchPriority="high"
              />
            )}
          </div>
          {product.images.length > 1 && (
            <div className="product-thumbnails">
              {product.images.map((image, index) => (
                <button
                  key={image.url}
                  className={photo === index ? "is-selected" : ""}
                  aria-label={`Voir la photo ${index + 1}`}
                  aria-pressed={photo === index}
                  onClick={() => setPhoto(index)}
                >
                  <img
                    src={image.url}
                    alt={image.alt || `${product.name}, photo ${index + 1}`}
                  />
                </button>
              ))}
            </div>
          )}
        </section>
        <section className="product-buy">
          <span className="eyebrow">
            {product.brand || product.category.name}
          </span>
          <h1>{product.name}</h1>
          <p className="detail-short-description">{product.shortDescription}</p>
          <div className="detail-price">
            <strong>{formatMad(salePrice ?? regularPrice)}</strong>
            {salePrice !== null && salePrice < regularPrice && (
              <del>{formatMad(regularPrice)}</del>
            )}
          </div>
          {!stock && <p className="detail-out">Actuellement épuisé</p>}
          <form onSubmit={add} className="detail-buy-box">
            {product.variants.length > 0 && (
              <label className="variant-select-label">
                Choisissez une option
                <select
                  value={variantId ?? ""}
                  onChange={(event) => {
                    setVariantId(event.target.value);
                    setQuantity("1");
                    setAdded(false);
                    setActionError("");
                  }}
                >
                  {product.variants.map((variant) => (
                    <option key={variant.id} value={variant.id}>
                      {variant.name}
                      {variant.stockQuantity === 0 ? " — épuisé" : ""}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {stock > 0 && (
              <div className="detail-qty-row">
                <span>Quantité</span>
                <div className="quantity-stepper detail-stepper">
                  <button
                    type="button"
                    aria-label="Diminuer la quantité"
                    onClick={() =>
                      setQuantity(String(Math.max(1, Number(quantity) - 1)))
                    }
                    disabled={Number(quantity) <= 1}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, Math.min(99, stock))}
                    step={1}
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    aria-label="Quantité"
                    required
                  />
                  <button
                    type="button"
                    aria-label="Augmenter la quantité"
                    onClick={() =>
                      setQuantity(
                        String(
                          Math.min(Math.min(99, stock), Number(quantity) + 1),
                        ),
                      )
                    }
                    disabled={Number(quantity) >= Math.min(99, stock)}
                  >
                    +
                  </button>
                </div>
              </div>
            )}
            {stock > 0 && (
              <div className="detail-total">
                <span>Total</span>
                <strong>
                  {formatMad(
                    (salePrice ?? regularPrice) *
                      Math.max(1, Math.floor(Number(quantity) || 1)),
                  )}
                </strong>
              </div>
            )}
            <button
              className="button button-brown detail-add-button"
              type="submit"
              disabled={!maxAdd || cart.busy || buying}
            >
              <ShoppingBag size={18} />
              {!stock
                ? "Épuisé"
                : !maxAdd
                  ? "Déjà dans votre panier"
                  : "Ajouter au panier"}
            </button>
            {stock > 0 && (
              <button
                type="button"
                className="button button-yellow buy-now-button detail-buy-button"
                onClick={() =>
                  void buyNow(
                    product.id,
                    variantId,
                    Math.max(1, Math.floor(Number(quantity) || 1)),
                  )
                }
                disabled={cart.busy || buying}
              >
                <Zap size={18} />
                {buying ? "Un instant…" : "Acheter maintenant"}
              </button>
            )}
          </form>
          {(actionError || buyError) && (
            <p className="form-error" role="alert">
              {actionError || buyError}
            </p>
          )}
          {added && (
            <div className="form-success" role="status">
              <Check size={16} />
              Ajouté à votre panier.{" "}
              <Link to="/cart">
                Voir le panier
                <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </section>
      </div>
      <section className="product-information">
        <div>
          <span className="eyebrow">EN DÉTAIL</span>
          <h2>Description.</h2>
          <p className="product-long-description">{product.description}</p>
          {product.compatibility.length > 0 && (
            <div className="compatibility">
              <h3>Compatibilité</h3>
              <div>
                {product.compatibility.map((value) => (
                  <span key={value}>{value}</span>
                ))}
              </div>
            </div>
          )}
        </div>
        {specifications.length > 0 && (
          <div className="specifications">
            <h2>Caractéristiques</h2>
            <dl>
              {specifications.map((spec, index) => (
                <div key={`${spec.name}-${index}`}>
                  <dt>{spec.name}</dt>
                  <dd>{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </section>
      {related.length > 0 && (
        <section className="section related-products">
          <div className="section-heading">
            <div>
              <span className="eyebrow">À DÉCOUVRIR AUSSI</span>
              <h2>Vous aimerez aussi.</h2>
            </div>
          </div>
          <div className="product-grid">
            {related.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
