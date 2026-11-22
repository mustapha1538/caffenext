import { HomeSlider } from "./HomeSlider";
import { useEffect, useState } from "react";
import { api } from "../services/api";
import type { CatalogResponse, Product } from "../types";
import { ProductCard } from "./ProductCard";
import { firstCategoryKey } from "../data/categories";

// "Nos produits": products of the open rayon, A to Z (the "Nouveautés" row already shows the newest).
// When more rayons open again, this can go back to one product per rayon.
export function RayonProducts() {
  const [items, setItems] = useState<Product[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    api<CatalogResponse>(
      `/catalog/products?group=${firstCategoryKey}&limit=8&sort=name-asc`,
      { signal: controller.signal },
    )
      .then((data) => setItems(data.items))
      .catch((error) => {
        if (error.name !== "AbortError") setItems([]);
      });
    return () => controller.abort();
  }, []);
  if (items && !items.length) return null;
  return (
    <section className="section wrap rayon-products">
      <div className="rayon-products-head">
        <span className="eyebrow">NOS PRODUITS</span>
      </div>
      {!items ? (
        <div className="catalog-loading" role="status">
          <span className="spinner" /> Chargement des produits…
        </div>
      ) : (
        <HomeSlider label="Nos produits">
          {items.map((product) => (
            <ProductCard product={product} key={product.id} />
          ))}
        </HomeSlider>
      )}
    </section>
  );
}
