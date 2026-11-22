import { useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { categories, firstCategoryKey } from "../data/categories";
import { CatalogPreview } from "../components/CatalogPreview";
import "../shop.css";
import { Breadcrumbs } from "../components/Breadcrumbs";
export function Shop() {
  const [params, setParams] = useSearchParams();
  const [total, setTotal] = useState<number | null>(null);
  const active = categories.find(
    (category) => category.key === params.get("group"),
  );
  // There is no "all products" page: open the first rayon unless the customer searched.
  const redirect = !active && !params.get("q");
  const query = new URLSearchParams();
  if (active) query.set("group", active.key);
  if (params.get("q")) query.set("q", params.get("q")!.slice(0, 100));
  const sort = ["newest", "name-asc", "price-asc", "price-desc"].includes(
    params.get("sort") ?? "",
  )
    ? params.get("sort")!
    : "newest";
  query.set("sort", sort);
  const page = Math.max(1, Math.min(1000, Number(params.get("page")) || 1));
  query.set("page", String(Math.floor(page)));
  if (redirect)
    return <Navigate to={`/shop?group=${firstCategoryKey}`} replace />;
  return (
    <div className="wrap shop-page">
      <Breadcrumbs
        items={[
          { label: "Accueil", to: "/" },
          { label: active ? active.short : "Recherche" },
        ]}
      />
      <h1 className="shop-title">
        {params.get("q")
          ? `Résultats pour « ${params.get("q")!.slice(0, 100)} »`
          : (active?.name ?? "")}
      </h1>
      <div className="shop-toolbar">
        <label className="sort-label">
          <SlidersHorizontal size={16} />
          <span className="sr-only">Trier les produits</span>
          <select
            value={sort}
            onChange={(event) => {
              const next = new URLSearchParams(params);
              next.set("sort", event.target.value);
              next.delete("page");
              setParams(next);
            }}
          >
            <option value="newest">Par défaut</option>
            <option value="name-asc">De A à Z</option>
            <option value="price-asc">Prix croissant</option>
            <option value="price-desc">Prix décroissant</option>
          </select>
        </label>
        {total !== null && (
          <span className="shop-count">
            {total} {total === 1 ? "produit" : "produits"}
          </span>
        )}
      </div>
      <CatalogPreview
        query={query.toString()}
        paginated
        fill={!params.get("q")}
        onTotal={setTotal}
      />
    </div>
  );
}
