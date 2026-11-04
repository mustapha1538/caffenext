import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Plus,
  ArrowUpRight,
  Archive,
  PackageOpen,
  RefreshCw,
} from "lucide-react";
import { api } from "../services/api";
import { AdminGate } from "../components/AdminGate";
import type { AdminProduct } from "../types/admin";
interface ProductList {
  products: AdminProduct[];
  total: number;
  page: number;
  limit: number;
}
export function AdminProducts() {
  return (
    <AdminGate>
      <ProductListPage />
    </AdminGate>
  );
}
function ProductListPage() {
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
  return (
    <section className="wrap admin-products-page">
      <div className="breadcrumbs">
        <Link to="/admin">Administrator workspace</Link>
        <ArrowUpRight size={12} />
        <span>Products</span>
      </div>
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">YOUR CATALOG</span>
          <h1>Products & images.</h1>
          <p>
            Add your real products, upload their photos, and publish when ready.
          </p>
        </div>
        <Link to="/admin/products/new" className="button button-brown">
          <Plus size={18} />
          Add product
        </Link>
      </div>
      {error && (
        <div className="form-error" role="alert">
          {error}
          <button
            type="button"
            className="text-link"
            onClick={() => setReload((value) => value + 1)}
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}
      {!data && !error && (
        <div className="catalog-loading" role="status">
          <span className="spinner" />
          Loading products…
        </div>
      )}
      {data && !data.products.length && (
        <div className="empty-state">
          <PackageOpen size={32} />
          <h2>Your first product starts here.</h2>
          <p>
            Add a name, price, stock and photo. Save a draft or publish it to
            your shop.
          </p>
          <Link to="/admin/products/new" className="button button-brown">
            <Plus size={17} />
            Add your first product
          </Link>
        </div>
      )}
      {data && data.products.length > 0 && (
        <>
          <p className="result-count">{data.total} products</p>
          <div className="admin-table-scroll">
            <table className="admin-product-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Price (MAD)</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.products.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <div className="admin-product-name">
                        {product.images[0] ? (
                          <img
                            src={product.images[0].url}
                            alt={product.images[0].alt}
                          />
                        ) : (
                          <PackageOpen size={25} />
                        )}
                        <Link to={`/admin/products/${product._id}/edit`}>
                          {product.name}
                        </Link>
                      </div>
                    </td>
                    <td>{product.sku}</td>
                    <td>
                      {(
                        (product.discountPriceCentimes ??
                          product.priceCentimes) / 100
                      ).toFixed(2)}
                      {product.variants.length > 0 && <small>Variants</small>}
                    </td>
                    <td>
                      {product.variants.length
                        ? "Per variant"
                        : product.stockQuantity}
                    </td>
                    <td>
                      <span className={`status-pill status-${product.status}`}>
                        {product.status === "active"
                          ? "Published"
                          : product.status === "draft"
                            ? "Draft"
                            : "Archived"}
                      </span>
                    </td>
                    <td>
                      <div className="admin-actions">
                        <Link
                          className="text-link"
                          to={`/admin/products/${product._id}/edit`}
                        >
                          Edit
                          <ArrowUpRight size={14} />
                        </Link>
                        {product.status !== "archived" && (
                          <button
                            className="icon-button"
                            title="Archive product"
                            aria-label={`Archive ${product.name}`}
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
          {data.total > data.limit && (
            <div className="pagination">
              <button
                className="button button-outline"
                disabled={page <= 1}
                onClick={() => setParams({ page: String(page - 1) })}
              >
                Previous
              </button>
              <span>
                Page {page} of {Math.ceil(data.total / data.limit)}
              </span>
              <button
                className="button button-outline"
                disabled={page >= Math.ceil(data.total / data.limit)}
                onClick={() => setParams({ page: String(page + 1) })}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
      {confirm && (
        <div
          className="admin-confirm"
          role="alert"
          aria-labelledby="archive-title"
        >
          <h2 id="archive-title">Archive “{confirm.name}”?</h2>
          <p>
            This hides it from the shop and keeps the product and images. You
            can publish it again from Edit.
          </p>
          <div className="admin-actions">
            <button
              className="button button-brown"
              onClick={archive}
              disabled={Boolean(busy)}
            >
              {busy ? "Archiving…" : "Archive product"}
            </button>
            <button
              className="button button-outline"
              onClick={() => setConfirm(null)}
              disabled={Boolean(busy)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
