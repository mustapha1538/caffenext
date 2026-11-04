import { useEffect, useState, type FormEvent, type ChangeEvent } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { ArrowLeft, Plus, Upload, X, Save, ArrowUpRight } from "lucide-react";
import { AdminGate } from "../components/AdminGate";
import { api } from "../services/api";
import type { AdminProduct, AdminCategory, AdminImage } from "../types/admin";
import { slugify, toCentimes } from "../utils/product-form";
import { prepareProductPhoto } from "../utils/images";
const kinds = [
  ["accessory", "Accessory / barista tool"],
  ["capsule", "Coffee capsules"],
  ["pod", "Coffee pods"],
  ["beans", "Coffee beans"],
  ["ground-coffee", "Ground coffee"],
  ["machine", "Coffee machine"],
  ["grinder", "Coffee grinder"],
  ["cleaning", "Cleaning product"],
  ["spare-part", "Spare part"],
];
export function AdminProductEditor() {
  return (
    <AdminGate>
      <ProductEditor />
    </AdminGate>
  );
}
function ProductEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(
    location.state?.saved
      ? "Product saved. Its current status is shown below."
      : "",
  );
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState<AdminImage[]>([]);
  const [category, setCategory] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setReady(false);
    setError("");
    Promise.all([
      api<{ categories: AdminCategory[] }>("/admin/categories", {
        signal: controller.signal,
      }),
      id
        ? api<{ product: AdminProduct }>(`/admin/products/${id}`, {
            signal: controller.signal,
          })
        : Promise.resolve(null),
    ])
      .then(([result, record]) => {
        setCategories(result.categories);
        const current = record?.product ?? null;
        setProduct(current);
        setImages(current?.images ?? []);
        setName(current?.name ?? "");
        setSlug(current?.slug ?? "");
        setCategory(current?.category ?? "");
        setReady(true);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, [id]);
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    if (images.length + files.length > 6) {
      setError("Use at most 6 images per product.");
      return;
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      setError("Each image must be 5 MB or smaller.");
      return;
    }
    setUploading(true);
    setError("");
    setMessage("");
    try {
      const data = new FormData();
      for (const file of files)
        data.append(
          "images",
          await prepareProductPhoto(file),
          "product-photo.webp",
        );
      const result = await api<{ images: AdminImage[] }>("/admin/uploads", {
        method: "POST",
        body: data,
      });
      setImages((previous) => [
        ...previous,
        ...result.images.map((image) => ({
          ...image,
          alt: name || "Product photo",
        })),
      ]);
      setMessage(
        "Images uploaded. Save the product to keep them in its listing.",
      );
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setUploading(false);
    }
  }
  async function addCategory() {
    if (!categoryName.trim()) return;
    setAddingCategory(true);
    setError("");
    try {
      const result = await api<{ category: AdminCategory }>(
        "/admin/categories",
        {
          method: "POST",
          body: {
            name: categoryName.trim(),
            slug: slugify(categoryName),
            description: "",
          },
        },
      );
      setCategories((previous) => [...previous, result.category]);
      setCategory(result.category._id);
      setCategoryName("");
      setMessage("Category created and selected.");
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setAddingCategory(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const data = new FormData(event.currentTarget);
    try {
      const sale = String(data.get("sale") ?? "").trim();
      const body = {
        name,
        slug,
        sku: String(data.get("sku")),
        description: String(data.get("description")),
        shortDescription: String(data.get("shortDescription")),
        kind: String(data.get("kind")),
        category,
        brand: String(data.get("brand")),
        priceCentimes: toCentimes(String(data.get("price"))),
        discountPriceCentimes: sale ? toCentimes(sale) : null,
        stockQuantity: product?.variants.length ? 0 : Number(data.get("stock")),
        status: String(data.get("status")),
        images: images.map((image) => ({
          ...image,
          alt: image.alt.trim() || name,
        })),
        isFeatured: data.get("featured") === "on",
        isBestSeller: data.get("bestseller") === "on",
        isNewArrival: data.get("new") === "on",
        compatibility: String(data.get("compatibility") ?? "")
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
        weightGrams: data.get("weight") ? Number(data.get("weight")) : null,
        packQuantity: data.get("pack") ? Number(data.get("pack")) : null,
        roast: data.get("roast") || null,
      };
      if (body.status === "active" && !images.length)
        throw new Error("Upload at least one photo before publishing.");
      if (
        body.discountPriceCentimes !== null &&
        body.discountPriceCentimes >= body.priceCentimes
      )
        throw new Error("Sale price must be lower than the regular price.");
      setBusy(true);
      const result = await api<{ product: AdminProduct }>(
        id ? `/admin/products/${id}` : "/admin/products",
        { method: id ? "PUT" : "POST", body },
      );
      setProduct(result.product);
      setMessage(
        result.product.status === "active"
          ? "Product published. It is now visible in the shop."
          : "Product saved. Drafts and archived products stay hidden from shoppers.",
      );
      if (!id)
        navigate(`/admin/products/${result.product._id}/edit`, {
          replace: true,
          state: { saved: true },
        });
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="wrap admin-editor-page">
      <Link to="/admin/products" className="text-link">
        <ArrowLeft size={16} />
        All products
      </Link>
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">YOUR CATALOG</span>
          <h1>{id ? "Edit product." : "Add your next essential."}</h1>
          <p>
            Enter prices in MAD. Choose Published to make the product visible to
            shoppers.
          </p>
        </div>
        <Link to="/shop" target="_blank" rel="noopener" className="text-link">
          View shop
          <ArrowUpRight size={16} />
        </Link>
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="form-success">
          {message}
        </p>
      )}
      {!ready && !error && (
        <div className="catalog-loading" role="status">
          <span className="spinner" />
          Loading editor…
        </div>
      )}
      {ready && (
        <form className="product-editor-form" onSubmit={submit}>
          <fieldset disabled={busy || uploading || addingCategory}>
            <div className="editor-columns">
              <div>
                <section className="editor-panel">
                  <h2>The essentials</h2>
                  <label>
                    Product name
                    <input
                      required
                      maxLength={200}
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        if (!id) setSlug(slugify(event.target.value));
                      }}
                      placeholder="e.g. Stainless steel milk pitcher"
                    />
                  </label>
                  <div className="form-row">
                    <label>
                      Product type
                      <select
                        name="kind"
                        defaultValue={product?.kind ?? "accessory"}
                      >
                        {kinds.map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Brand
                      <input
                        name="brand"
                        maxLength={100}
                        defaultValue={product?.brand ?? ""}
                        placeholder="Optional"
                      />
                    </label>
                  </div>
                  <label>
                    Short description
                    <textarea
                      name="shortDescription"
                      rows={2}
                      maxLength={500}
                      defaultValue={product?.shortDescription ?? ""}
                      placeholder="One or two lines for the product card."
                    />
                  </label>
                  <label>
                    Full description
                    <textarea
                      name="description"
                      required
                      rows={5}
                      maxLength={20000}
                      defaultValue={product?.description ?? ""}
                      placeholder="Describe the product, its materials and how to use it."
                    />
                  </label>
                  <div className="form-row">
                    <label>
                      SKU / product code
                      <input
                        name="sku"
                        required
                        pattern="[A-Za-z0-9][A-Za-z0-9._\-]{0,79}"
                        maxLength={80}
                        defaultValue={product?.sku ?? ""}
                        placeholder="e.g. PITCHER-350"
                      />
                      <small>Use a unique code for this product.</small>
                    </label>
                    <label>
                      URL slug
                      <input
                        required
                        value={slug}
                        onChange={(event) => setSlug(event.target.value)}
                        pattern="[a-z0-9]+(-[a-z0-9]+)*"
                        maxLength={160}
                      />
                      <small>Generated from the name; must be unique.</small>
                    </label>
                  </div>
                </section>
                <section className="editor-panel">
                  <h2>Product photos</h2>
                  <p className="editor-help">
                    Upload up to 6 JPG, PNG or WebP images, each under 5 MB. The
                    first photo appears in the shop.
                  </p>
                  <label className="image-upload-zone">
                    <Upload size={27} />
                    <strong>
                      {uploading
                        ? "Uploading…"
                        : "Choose photos from your computer"}
                    </strong>
                    <span>Clear photos on a simple background work best.</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      aria-label="Upload product photos"
                      onChange={upload}
                      disabled={uploading || images.length >= 6}
                    />
                  </label>
                  <div className="image-editor-grid">
                    {images.map((image, index) => (
                      <div className="image-editor-card" key={image.url}>
                        <img
                          src={image.url}
                          alt={image.alt || "Uploaded product photo"}
                        />
                        <span className="image-order">
                          {index === 0 ? "Cover photo" : `Photo ${index + 1}`}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove photo ${index + 1}`}
                          className="image-remove"
                          onClick={() =>
                            setImages((previous) =>
                              previous.filter(
                                (_, position) => position !== index,
                              ),
                            )
                          }
                        >
                          <X size={17} />
                        </button>
                        <label>
                          Image description
                          <input
                            maxLength={250}
                            value={image.alt}
                            onChange={(event) =>
                              setImages((previous) =>
                                previous.map((entry, position) =>
                                  position === index
                                    ? { ...entry, alt: event.target.value }
                                    : entry,
                                ),
                              )
                            }
                          />
                        </label>
                        {index > 0 && (
                          <button
                            type="button"
                            className="text-link"
                            onClick={() =>
                              setImages((previous) => [
                                previous[index],
                                ...previous.filter(
                                  (_, position) => position !== index,
                                ),
                              ])
                            }
                          >
                            Make cover photo
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <small className="editor-help">
                    Images are stored locally on this computer. Removing one
                    here removes it from this listing when you save; it does not
                    delete the original file.
                  </small>
                </section>
                <section className="editor-panel">
                  <h2>Compatibility & coffee details</h2>
                  <label>
                    Compatible systems / machines
                    <input
                      name="compatibility"
                      defaultValue={product?.compatibility.join(", ") ?? ""}
                      placeholder="e.g. Nespresso Original, 58 mm portafilters"
                    />
                    <small>
                      Separate entries with commas. Only claim compatibility you
                      have verified.
                    </small>
                  </label>
                  <div className="form-row">
                    <label>
                      Weight (grams)
                      <input
                        name="weight"
                        type="number"
                        min={1}
                        step={1}
                        defaultValue={product?.weightGrams ?? ""}
                        placeholder="Optional"
                      />
                    </label>
                    <label>
                      Items per pack
                      <input
                        name="pack"
                        type="number"
                        min={1}
                        step={1}
                        defaultValue={product?.packQuantity ?? ""}
                        placeholder="Optional"
                      />
                    </label>
                  </div>
                  <label>
                    Roast
                    <select name="roast" defaultValue={product?.roast ?? ""}>
                      <option value="">Not applicable</option>
                      <option value="light">Light</option>
                      <option value="medium">Medium</option>
                      <option value="medium-dark">Medium dark</option>
                      <option value="dark">Dark</option>
                    </select>
                  </label>
                </section>
              </div>
              <aside>
                <section className="editor-panel">
                  <h2>Price & stock</h2>
                  <label>
                    Regular price (MAD)
                    <input
                      name="price"
                      required
                      inputMode="decimal"
                      defaultValue={
                        product ? (product.priceCentimes / 100).toFixed(2) : ""
                      }
                      placeholder="149.90"
                    />
                  </label>
                  <label>
                    Sale price (MAD)
                    <input
                      name="sale"
                      inputMode="decimal"
                      defaultValue={
                        product?.discountPriceCentimes != null
                          ? (product.discountPriceCentimes / 100).toFixed(2)
                          : ""
                      }
                      placeholder="Optional"
                    />
                    <small>Must be lower than the regular price.</small>
                  </label>
                  <label>
                    Stock quantity
                    <input
                      name="stock"
                      required
                      type="number"
                      min={0}
                      step={1}
                      defaultValue={product?.stockQuantity ?? 0}
                      disabled={Boolean(product?.variants.length)}
                    />
                  </label>
                  {Boolean(product?.variants.length) && (
                    <p className="editor-help">
                      This product uses variants. Existing variants are
                      preserved; variant editing will be added separately.
                    </p>
                  )}
                </section>
                <section className="editor-panel">
                  <h2>Category</h2>
                  <label>
                    Choose a category
                    <select
                      required
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                    >
                      <option value="">Select category</option>
                      {categories.map((category) => (
                        <option value={category._id} key={category._id}>
                          {category.name}
                          {!category.isActive ? " (inactive)" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="inline-category">
                    <label>
                      Or create a category
                      <input
                        value={categoryName}
                        onChange={(event) =>
                          setCategoryName(event.target.value)
                        }
                        maxLength={100}
                        placeholder="e.g. Barista tools"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={addCategory}
                      className="button button-outline"
                      disabled={addingCategory || !categoryName.trim()}
                    >
                      <Plus size={15} />
                      {addingCategory ? "Creating…" : "Create category"}
                    </button>
                  </div>
                </section>
                <section className="editor-panel">
                  <h2>Visibility</h2>
                  <label>
                    Product status
                    <select
                      name="status"
                      defaultValue={product?.status ?? "draft"}
                    >
                      <option value="draft">Draft — hidden</option>
                      <option value="active">
                        Published — visible in shop
                      </option>
                      <option value="archived">Archived — hidden</option>
                    </select>
                  </label>
                  <p className="editor-help">
                    Published products need an image and an active category.
                  </p>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="featured"
                      defaultChecked={product?.isFeatured ?? false}
                    />
                    Featured
                  </label>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="bestseller"
                      defaultChecked={product?.isBestSeller ?? false}
                    />
                    Best seller
                  </label>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="new"
                      defaultChecked={product?.isNewArrival ?? true}
                    />
                    New arrival
                  </label>
                  <button
                    type="submit"
                    className="button button-brown editor-save"
                    disabled={busy || uploading || addingCategory}
                  >
                    <Save size={17} />
                    {busy
                      ? "Saving…"
                      : uploading
                        ? "Uploading photos…"
                        : "Save product"}
                  </button>
                </section>
              </aside>
            </div>
          </fieldset>
        </form>
      )}
    </section>
  );
}
