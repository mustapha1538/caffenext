import { Link } from "react-router-dom";
import type { Product } from "../types";
import { formatMad } from "../utils/money";
export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <Link
        className="product-image product-image-link"
        to={`/products/${product.slug}`}
        aria-label={`View ${product.name}`}
      >
        <img
          src={product.images[0]?.url}
          alt={product.images[0]?.alt ?? product.name}
          loading="lazy"
        />
        {product.availableStock === 0 && (
          <span className="product-badge">Out of stock</span>
        )}
      </Link>
      <small>{product.brand || "CAFFENEXT"}</small>
      <h3>
        <Link to={`/products/${product.slug}`}>{product.name}</Link>
      </h3>
      <p>{product.shortDescription}</p>
      <strong>
        {product.hasVariants ? "From " : ""}
        {formatMad(product.displayPriceCentimes)}
      </strong>
      <Link
        className="text-link product-details-link"
        to={`/products/${product.slug}`}
      >
        View details <span aria-hidden="true">↗</span>
      </Link>
    </article>
  );
}
