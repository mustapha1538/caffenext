import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  ShoppingBag,
  Check,
  Package,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { api, ApiError } from "../services/api";
import { useCart } from "../context/cart-context";
import { formatMad } from "../utils/money";
import { lineKey } from "../utils/cart-storage";
import { ProductCard } from "../components/ProductCard";
import type { ProductDetails as ProductData, Product } from "../types";
export function ProductDetails() {
  const { slug } = useParams();
  const cart = useCart();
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
        document.title = `${result.product.name} — CAFFENEXT`;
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
            ? "This product is unavailable."
            : "We couldn’t load this product."}
        </h1>
        <p>{error}</p>
        {!notFound && (
          <button
            className="button button-outline"
            onClick={() => setReload((value) => value + 1)}
          >
            <RefreshCw size={16} />
            Try again
          </button>
        )}
        <Link className="button button-brown" to="/shop">
          Back to the shop
        </Link>
      </section>
    );
  if (!data)
    return (
      <div className="page-status" role="status">
        <span className="spinner" />
        Loading your next essential…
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
      ? [{ name: "Weight", value: `${product.weightGrams} g` }]
      : []),
    ...(product.packQuantity
      ? [{ name: "Pack quantity", value: String(product.packQuantity) }]
      : []),
    ...(product.roast
      ? [{ name: "Roast", value: product.roast.replace("-", " ") }]
      : []),
    ...(product.origin ? [{ name: "Origin", value: product.origin }] : []),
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
  return (
    <div className="wrap product-page">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <ChevronRight size={12} />
        <Link to="/shop">Shop</Link>
        <ChevronRight size={12} />
        <span>{product.name}</span>
      </div>
      <div className="product-detail-grid">
        <section className="product-gallery" aria-label="Product images">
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
                  aria-label={`View photo ${index + 1}`}
                  aria-pressed={photo === index}
                  onClick={() => setPhoto(index)}
                >
                  <img
                    src={image.url}
                    alt={image.alt || `${product.name} photo ${index + 1}`}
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
          <p className={`stock-label ${stock > 0 ? "in-stock" : "no-stock"}`}>
            <span />
            {stock > 0
              ? `In stock · ${stock} available`
              : "Currently out of stock"}
          </p>
          <form onSubmit={add}>
            {product.variants.length > 0 && (
              <label className="variant-select-label">
                Choose your option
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
                      {variant.stockQuantity === 0 ? " — out of stock" : ""}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="detail-add-row">
              <label>
                Quantity
                <input
                  type="number"
                  min={1}
                  max={maxAdd || 1}
                  step={1}
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  required
                  disabled={!maxAdd || cart.busy}
                />
              </label>
              <button
                className="button button-brown"
                type="submit"
                disabled={!maxAdd || cart.busy}
              >
                <ShoppingBag size={18} />
                {cart.busy
                  ? "Checking availability…"
                  : !stock
                    ? "Out of stock"
                    : !maxAdd
                      ? "Already in your cart"
                      : "Add to cart"}
              </button>
            </div>
          </form>
          {inCart > 0 && (
            <p className="cart-existing-note">
              {inCart} already in your cart.{" "}
              <Link to="/cart">
                View cart
                <ArrowRight size={13} />
              </Link>
            </p>
          )}
          {actionError && (
            <p className="form-error" role="alert">
              {actionError}
            </p>
          )}
          {added && (
            <div className="form-success" role="status">
              <Check size={16} />
              Added to your cart.{" "}
              <Link to="/cart">
                View cart
                <ArrowRight size={14} />
              </Link>
            </div>
          )}
          <div className="product-meta">
            <span>SKU: {product.sku}</span>
            <span>Category: {product.category.name}</span>
          </div>
          <p className="detail-cart-note">
            Your cart is saved in this browser. Adding an item does not reserve
            stock. Checkout is being prepared.
          </p>
        </section>
      </div>
      <section className="product-information">
        <div>
          <span className="eyebrow">GET TO KNOW YOUR NEXT ESSENTIAL</span>
          <h2>The details.</h2>
          <p className="product-long-description">{product.description}</p>
          {product.compatibility.length > 0 && (
            <div className="compatibility">
              <h3>Compatibility</h3>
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
            <h2>Specifications</h2>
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
              <span className="eyebrow">COMPLETE YOUR RITUAL</span>
              <h2>You might also like.</h2>
            </div>
            <Link className="text-link" to="/shop">
              Explore the shop
              <ArrowRight size={16} />
            </Link>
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
