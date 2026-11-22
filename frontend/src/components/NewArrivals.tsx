import { HomeSlider } from "./HomeSlider";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { api } from "../services/api";
import type { CatalogResponse, Product } from "../types";
import { categories } from "../data/categories";
import { ProductCard } from "./ProductCard";

// "Nouveautés": the 8 most recently added products. Until there are 8,
// the remaining places show "Bientôt disponible" cards in the same shape.
const slots = 8;

export function NewArrivals() {
  const [items, setItems] = useState<Product[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    api<CatalogResponse>(`/catalog/products?limit=${slots}&sort=newest`, {
      signal: controller.signal,
    })
      .then((data) => setItems(data.items))
      .catch((error) => {
        if (error.name !== "AbortError") setItems([]);
      });
    return () => controller.abort();
  }, []);
  const missing = items ? Math.max(0, slots - items.length) : 0;
  return (
    <section className="section wrap new-arrivals">
      <div className="rayon-products-head">
        <span className="eyebrow">NOUVEAUTÉS</span>
      </div>
      {!items ? (
        <div className="catalog-loading" role="status">
          <span className="spinner" /> Chargement des nouveautés…
        </div>
      ) : (
        <HomeSlider label="Nouveautés">
          {items.map((product) => (
            <ProductCard product={product} key={product.id} />
          ))}
          {Array.from({ length: missing }, (_, index) => (
            <UpcomingCard index={index} key={`upcoming-${index}`} />
          ))}
        </HomeSlider>
      )}
    </section>
  );
}

function UpcomingCard({ index }: { index: number }) {
  const category = categories[index % categories.length]!;
  return (
    <article className={`pcard pcard-soon tone-${category.tone}`}>
      <div className="pcard-image">
        <span className="pcard-soon-icon">
          <category.icon size={52} strokeWidth={1.2} />
        </span>
        <span className="pcard-badge pcard-badge-soon">
          <Sparkles size={12} /> Bientôt
        </span>
      </div>
      <h3 className="pcard-title">Bientôt disponible</h3>
      <p className="pcard-soon-text">Un nouveau produit arrive très vite.</p>
    </article>
  );
}
