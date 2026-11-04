import { useEffect, useState } from "react";
import { PackageOpen, RefreshCw } from "lucide-react";
import { api } from "../services/api";
import type { CatalogResponse } from "../types";
import { useSearchParams } from "react-router-dom";
export function CatalogPreview({
  query = "",
  compact = false,
  paginated = false,
}: {
  query?: string;
  compact?: boolean;
  paginated?: boolean;
}) {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<CatalogResponse | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError("");
    api<CatalogResponse>(`/catalog/products${query ? `?${query}` : ""}`, {
      signal: controller.signal,
    })
      .then(setData)
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, [query, attempt]);
  if (error)
    return (
      <div className="empty-state" role="alert">
        <PackageOpen />
        <h3>We couldn’t load the collection.</h3>
        <p>{error}</p>
        <button
          className="button button-outline"
          onClick={() => setAttempt((value) => value + 1)}
        >
          <RefreshCw size={16} /> Try again
        </button>
      </div>
    );
  if (!data)
    return (
      <div className="catalog-loading" role="status">
        <span className="spinner" /> Loading the collection…
      </div>
    );
  if (!data.items.length)
    return (
      <div className={`empty-state ${compact ? "empty-compact" : ""}`}>
        <span className="empty-icon">
          <PackageOpen size={28} />
        </span>
        <div>
          <h3>
            {query.includes("q=")
              ? "No matching essentials yet."
              : "Good things are brewing."}
          </h3>
          <p>
            {query.includes("q=")
              ? "Try another search or browse the full collection."
              : "Our collection is being prepared. Coffee essentials will appear here as they become available."}
          </p>
        </div>
      </div>
    );
  function changePage(page: number) {
    const next = new URLSearchParams(params);
    next.set("page", String(page));
    setParams(next);
  }
  return (
    <>
      <p className="result-count">
        {data.total} {data.total === 1 ? "essential" : "essentials"} in this
        collection
      </p>
      <div className="product-grid">
        {data.items.map((product) => (
          <article className="product-card" key={product.id}>
            <div className="product-image">
              <img
                src={product.images[0]?.url}
                alt={product.images[0]?.alt ?? product.name}
                loading="lazy"
              />
              {product.availableStock === 0 && (
                <span className="product-badge">Out of stock</span>
              )}
            </div>
            <small>{product.brand ?? "CAFFENEXT"}</small>
            <h3>{product.name}</h3>
            <p>{product.shortDescription}</p>
            <strong>
              {product.hasVariants ? "From " : ""}
              {new Intl.NumberFormat("en-MA", {
                style: "currency",
                currency: "MAD",
              }).format(product.displayPriceCentimes / 100)}
            </strong>
          </article>
        ))}
      </div>
      {paginated && data.total > data.limit && (
        <div className="pagination">
          <button
            className="button button-outline"
            disabled={data.page <= 1}
            onClick={() => changePage(data.page - 1)}
          >
            Previous page
          </button>
          <span>
            Page {data.page} of {Math.ceil(data.total / data.limit)}
          </span>
          <button
            className="button button-outline"
            disabled={data.page >= Math.ceil(data.total / data.limit)}
            onClick={() => changePage(data.page + 1)}
          >
            Next page
          </button>
        </div>
      )}
    </>
  );
}
