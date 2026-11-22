import { ProductCard } from "./ProductCard";
import { useEffect, useState } from "react";
import { PackageOpen, RefreshCw } from "lucide-react";
import { api } from "../services/api";
import type { CatalogResponse } from "../types";
import { useSearchParams } from "react-router-dom";
import { categories, groupOfKind } from "../data/categories";
import { ComingSoonCard } from "./StoreSections";
export function CatalogPreview({
  query = "",
  compact = false,
  paginated = false,
  fill = false,
  onTotal,
}: {
  query?: string;
  compact?: boolean;
  paginated?: boolean;
  /** Fill a short first row with category cards so the grid never looks empty. */
  fill?: boolean;
  /** When given, the page shows the product count itself (e.g. in its toolbar). */
  onTotal?: (total: number | null) => void;
}) {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<CatalogResponse | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError("");
    onTotal?.(null);
    api<CatalogResponse>(`/catalog/products${query ? `?${query}` : ""}`, {
      signal: controller.signal,
    })
      .then((response) => {
        setData(response);
        onTotal?.(response.total);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, [query, attempt]);
  if (error)
    return (
      <div className="empty-state" role="alert">
        <PackageOpen />
        <h3>Impossible d’afficher les produits pour le moment.</h3>
        <p>{error}</p>
        <button
          className="button button-outline"
          onClick={() => setAttempt((value) => value + 1)}
        >
          <RefreshCw size={16} /> Réessayer
        </button>
      </div>
    );
  if (!data)
    return (
      <div className="catalog-loading" role="status">
        <span className="spinner" /> Chargement des produits…
      </div>
    );
  if (!data.items.length)
    return (
      <>
        <div className={`empty-state ${compact ? "empty-compact" : ""}`}>
          <span className="empty-icon">
            <PackageOpen size={28} />
          </span>
          <div>
            <h3>
              {query.includes("q=")
                ? "Aucun produit ne correspond à votre recherche."
                : "De nouveaux produits arrivent bientôt."}
            </h3>
            <p>
              {query.includes("q=")
                ? "Essayez un autre mot ou parcourez toute la boutique."
                : "Notre sélection est en préparation. Les produits apparaîtront ici dès qu’ils seront disponibles."}
            </p>
          </div>
        </div>
        {fill && (
          <div className="product-grid empty-fillers">
            {categories
              .filter(
                (category) =>
                  category.key !== new URLSearchParams(query).get("group"),
              )
              .slice(0, 4)
              .map((category) => (
                <ComingSoonCard categoryKey={category.key} key={category.key} />
              ))}
          </div>
        )}
      </>
    );
  const activeGroup = new URLSearchParams(query).get("group");
  const shownGroups = new Set(
    data.items.map((item) => groupOfKind[item.kind] ?? ""),
  );
  const fillers =
    fill && data.items.length < 4
      ? [
          ...categories.filter((category) => category.key === activeGroup),
          ...categories.filter(
            (category) =>
              category.key !== activeGroup && !shownGroups.has(category.key),
          ),
          ...categories.filter(
            (category) =>
              category.key !== activeGroup && shownGroups.has(category.key),
          ),
        ].slice(0, 4 - data.items.length)
      : [];
  function changePage(page: number) {
    const next = new URLSearchParams(params);
    next.set("page", String(page));
    setParams(next);
  }
  return (
    <>
      {!onTotal && (
        <p className="result-count">
          {data.total} {data.total === 1 ? "produit" : "produits"} dans cette
          sélection
        </p>
      )}
      <div className="product-grid">
        {data.items.map((product) => (
          <ProductCard product={product} key={product.id} />
        ))}
        {fillers.map((category) => (
          <ComingSoonCard categoryKey={category.key} key={category.key} />
        ))}
      </div>
      {paginated && data.total > data.limit && (
        <div className="pagination">
          <button
            className="button button-outline"
            disabled={data.page <= 1}
            onClick={() => changePage(data.page - 1)}
          >
            Page précédente
          </button>
          <span>
            Page {data.page} sur {Math.ceil(data.total / data.limit)}
          </span>
          <button
            className="button button-outline"
            disabled={data.page >= Math.ceil(data.total / data.limit)}
            onClick={() => changePage(data.page + 1)}
          >
            Page suivante
          </button>
        </div>
      )}
    </>
  );
}
