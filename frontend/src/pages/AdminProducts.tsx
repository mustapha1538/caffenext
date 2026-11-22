import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Archive, Package, Pencil, PlusCircle } from "lucide-react";
import { api } from "../services/api";
import type { AdminProduct } from "../types/admin";
import { formatMad } from "../utils/money";
interface ProductList {
  products: AdminProduct[];
  total: number;
  page: number;
  limit: number;
}
const statusText = {
  active: "Publié",
  draft: "Brouillon",
  archived: "Archivé",
};
export function AdminProducts() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(
    1,
    Math.min(1000, Math.floor(Number(params.get("page")) || 1)),
  );
  const [data, setData] = useState<ProductList | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState("");
  const [confirm, setConfirm] = useState<AdminProduct | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setData(null);
    api<ProductList>(`/admin/products?page=${page}`, {
      signal: controller.signal,
    })
      .then(setData)
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, [page, reload]);
  async function archive() {
    if (!confirm) return;
    setBusy(confirm._id);
    setError("");
    try {
      await api(`/admin/products/${confirm._id}/archive`, {
        method: "POST",
        body: {},
      });
      setConfirm(null);
      setReload((value) => value + 1);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy("");
    }
  }
  const pages = data ? Math.ceil(data.total / data.limit) : 1;
  return (
    <div className="admin-page">
      <header className="admin-page-top">
        <div>
          <h1>Produits</h1>
          <p>
            {data
              ? `${data.total} produit(s) dans votre catalogue.`
              : "Votre catalogue."}
          </p>
        </div>
        <Link to="/admin/products/new" className="admin-button">
          <PlusCircle size={18} />
          Ajouter un produit
        </Link>
      </header>
      {error && (
        <p className="admin-alert" role="alert">
          {error}{" "}
          <button
            type="button"
            className="admin-link"
            onClick={() => setReload((value) => value + 1)}
          >
            Réessayer
          </button>
        </p>
      )}
      {!data && !error && (
        <div className="admin-loading" role="status">
          <span className="spinner" /> Chargement des produits…
        </div>
      )}
      {data && !data.products.length && (
        <section className="admin-card admin-empty-card">
          <Package size={34} />
          <h2>Aucun produit pour le moment</h2>
          <p>Ajoutez une photo, un nom et un prix : c’est tout.</p>
          <Link to="/admin/products/new" className="admin-button">
            <PlusCircle size={18} />
            Ajouter mon premier produit
          </Link>
        </section>
      )}
      {data && data.products.length > 0 && (
        <section className="admin-card admin-card-flush">
          <div className="admin-table-wrap">
            <table className="admin-table products-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Prix</th>
                  <th>Stock</th>
                  <th>Statut</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.products.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <Link
                        to={`/admin/products/${product._id}/edit`}
                        className="product-cell"
                      >
                        {product.images[0] ? (
                          <img src={product.images[0].url} alt="" />
                        ) : (
                          <span className="product-cell-empty">
                            <Package size={20} />
                          </span>
                        )}
                        <span>
                          <strong>{product.name}</strong>
                          <small>{product.sku}</small>
                        </span>
                      </Link>
                    </td>
                    <td>
                      {formatMad(
                        product.discountPriceCentimes ?? product.priceCentimes,
                      )}
                      {product.discountPriceCentimes != null && (
                        <small className="price-was">
                          {formatMad(product.priceCentimes)}
                        </small>
                      )}
                    </td>
                    <td>
                      {product.variants.length ? (
                        "Par variante"
                      ) : (
                        <span
                          className={
                            product.stockQuantity === 0
                              ? "stock-out"
                              : product.stockQuantity <= 3
                                ? "stock-low"
                                : ""
                          }
                        >
                          {product.stockQuantity === 0
                            ? "Épuisé"
                            : product.stockQuantity}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`admin-pill pill-${product.status}`}>
                        {statusText[product.status]}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <Link
                          to={`/admin/products/${product._id}/edit`}
                          className="admin-button admin-button-ghost admin-button-small"
                        >
                          <Pencil size={15} />
                          Modifier
                        </Link>
                        {product.status !== "archived" && (
                          <button
                            type="button"
                            className="admin-icon-button"
                            title="Archiver"
                            aria-label={`Archiver ${product.name}`}
                            onClick={() => setConfirm(product)}
                            disabled={Boolean(busy)}
                          >
                            <Archive size={17} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {data && pages > 1 && (
        <div className="admin-pagination">
          <button
            className="admin-button admin-button-ghost"
            disabled={page <= 1}
            onClick={() => setParams({ page: String(page - 1) })}
          >
            Précédent
          </button>
          <span>
            Page {page} sur {pages}
          </span>
          <button
            className="admin-button admin-button-ghost"
            disabled={page >= pages}
            onClick={() => setParams({ page: String(page + 1) })}
          >
            Suivant
          </button>
        </div>
      )}
      {confirm && (
        <div className="admin-modal-backdrop">
          <div
            className="admin-modal"
            role="alertdialog"
            aria-labelledby="archive-title"
          >
            <h2 id="archive-title">Archiver « {confirm.name} » ?</h2>
            <p>
              Le produit sera retiré de la boutique mais conservé avec ses
              photos. Vous pourrez le republier plus tard.
            </p>
            <div className="row-actions">
              <button
                className="admin-button"
                onClick={() => void archive()}
                disabled={Boolean(busy)}
              >
                {busy ? "Archivage…" : "Archiver"}
              </button>
              <button
                className="admin-button admin-button-ghost"
                onClick={() => setConfirm(null)}
                disabled={Boolean(busy)}
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
