import { useEffect, useState, type FormEvent, type ChangeEvent } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  EyeOff,
  ImagePlus,
  Plus,
  Save,
  Star,
  X,
} from "lucide-react";
import { api } from "../services/api";
import type { AdminProduct, AdminCategory, AdminImage } from "../types/admin";
import { slugify, toCentimes } from "../utils/product-form";
import { prepareProductPhoto } from "../utils/images";
import { formatMad } from "../utils/money";
const kinds = [
  ["accessory", "Accessoire / outil barista"],
  ["capsule", "Capsules de café"],
  ["pod", "Dosettes de café"],
  ["beans", "Café en grains"],
  ["ground-coffee", "Café moulu"],
  ["machine", "Machine à café"],
  ["grinder", "Moulin à café"],
  ["cleaning", "Produit d’entretien"],
  ["spare-part", "Pièce détachée"],
];
const skuFrom = (value: string) =>
  slugify(value).toUpperCase().slice(0, 80) || "";

// Simple product form: photos first, the essentials next, rarely used fields folded away.
export function AdminProductEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(
    location.state?.saved ? "Produit enregistré." : "",
  );
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState<AdminImage[]>([]);
  const [category, setCategory] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [skuTouched, setSkuTouched] = useState(false);
  const [price, setPrice] = useState("");
  const [status, setStatus] = useState<AdminProduct["status"]>("draft");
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
        setSku(current?.sku ?? "");
        setSkuTouched(Boolean(current));
        setPrice(current ? (current.priceCentimes / 100).toFixed(2) : "");
        setStatus(current?.status ?? "draft");
        setCategory(current?.category ?? "");
        setCreatingCategory(!result.categories.length);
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
      setError("6 photos maximum par produit.");
      return;
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      setError("Chaque photo doit faire 5 Mo maximum.");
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
          alt: name || "Photo du produit",
        })),
      ]);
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
      setCreatingCategory(false);
      setMessage("Catégorie créée et sélectionnée.");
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
        ...(id ? { expectedVersion: product?.__v ?? 0 } : {}),
        name,
        slug,
        sku: sku || skuFrom(name),
        description: String(data.get("description")),
        shortDescription: String(data.get("shortDescription")),
        kind: String(data.get("kind")),
        category,
        brand: String(data.get("brand")),
        priceCentimes: toCentimes(price),
        discountPriceCentimes: sale ? toCentimes(sale) : null,
        stockQuantity: product?.variants.length ? 0 : Number(data.get("stock")),
        status,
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
      if (!category) throw new Error("Choisissez une catégorie.");
      if (body.status === "active" && !images.length)
        throw new Error("Ajoutez au moins une photo avant de publier.");
      if (
        body.discountPriceCentimes !== null &&
        body.discountPriceCentimes >= body.priceCentimes
      )
        throw new Error(
          "Le prix promotionnel doit être inférieur au prix normal.",
        );
      setBusy(true);
      const result = await api<{ product: AdminProduct }>(
        id ? `/admin/products/${id}` : "/admin/products",
        { method: id ? "PUT" : "POST", body },
      );
      setProduct(result.product);
      setMessage(
        result.product.status === "active"
          ? "Produit publié. Il est visible dans la boutique."
          : "Produit enregistré. Il reste masqué pour les clients.",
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
  const pricePreview = (() => {
    try {
      return price ? formatMad(toCentimes(price)) : "— DH";
    } catch {
      return "— DH";
    }
  })();
  const locked = busy || uploading || addingCategory;
  return (
    <div className="admin-page">
      <header className="admin-page-top">
        <div>
          <Link to="/admin/products" className="admin-back">
            <ArrowLeft size={16} />
            Produits
          </Link>
          <h1>{id ? "Modifier le produit" : "Nouveau produit"}</h1>
        </div>
      </header>
      {error && (
        <p role="alert" className="admin-alert">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="admin-success">
          <Check size={18} />
          {message}
        </p>
      )}
      {!ready && !error && (
        <div className="admin-loading" role="status">
          <span className="spinner" /> Chargement…
        </div>
      )}
      {ready && (
        <form className="editor" onSubmit={submit}>
          <fieldset disabled={locked}>
            <div className="editor-grid">
              <div className="editor-main">
                <section className="admin-card">
                  <h2 className="editor-title">1. Photos</h2>
                  <div className="photo-grid">
                    {images.map((image, index) => (
                      <figure
                        key={image.url}
                        className={index === 0 ? "is-cover" : ""}
                      >
                        <img src={image.url} alt={image.alt || "Photo"} />
                        {index === 0 ? (
                          <span className="photo-badge">
                            <Star size={13} /> Principale
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="photo-badge photo-make-cover"
                            onClick={() =>
                              setImages((previous) => [
                                previous[index]!,
                                ...previous.filter(
                                  (_, position) => position !== index,
                                ),
                              ])
                            }
                          >
                            Mettre en principale
                          </button>
                        )}
                        <button
                          type="button"
                          className="photo-remove"
                          aria-label={`Retirer la photo ${index + 1}`}
                          onClick={() =>
                            setImages((previous) =>
                              previous.filter(
                                (_, position) => position !== index,
                              ),
                            )
                          }
                        >
                          <X size={16} />
                        </button>
                      </figure>
                    ))}
                    {images.length < 6 && (
                      <label
                        className={`photo-add ${images.length ? "" : "is-large"}`}
                      >
                        <ImagePlus size={30} />
                        <strong>
                          {uploading ? "Envoi en cours…" : "Ajouter des photos"}
                        </strong>
                        <span>JPG, PNG, WebP ou AVIF · 6 max · 5 Mo chacune</span>
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          aria-label="Ajouter des photos"
                          onChange={upload}
                          disabled={uploading}
                        />
                      </label>
                    )}
                  </div>
                </section>

                <section className="admin-card">
                  <h2 className="editor-title">2. Informations</h2>
                  <label className="field">
                    <span>Nom du produit</span>
                    <input
                      required
                      maxLength={200}
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        if (!id) setSlug(slugify(event.target.value));
                        if (!skuTouched) setSku(skuFrom(event.target.value));
                      }}
                      placeholder="ex. Pot à lait en inox 350 ml"
                    />
                  </label>
                  <div className="field-row">
                    <label className="field">
                      <span>Catégorie</span>
                      {creatingCategory ? (
                        <span className="inline-create">
                          <input
                            value={categoryName}
                            onChange={(event) =>
                              setCategoryName(event.target.value)
                            }
                            maxLength={100}
                            placeholder="Nom de la nouvelle catégorie"
                          />
                          <button
                            type="button"
                            className="admin-button"
                            onClick={() => void addCategory()}
                            disabled={addingCategory || !categoryName.trim()}
                          >
                            {addingCategory ? "…" : "Créer"}
                          </button>
                        </span>
                      ) : (
                        <select
                          value={category}
                          onChange={(event) => {
                            if (event.target.value === "__new")
                              setCreatingCategory(true);
                            else setCategory(event.target.value);
                          }}
                        >
                          <option value="">Choisir…</option>
                          {categories.map((entry) => (
                            <option value={entry._id} key={entry._id}>
                              {entry.name}
                              {!entry.isActive ? " (inactive)" : ""}
                            </option>
                          ))}
                          <option value="__new">+ Nouvelle catégorie</option>
                        </select>
                      )}
                    </label>
                    <label className="field">
                      <span>Type de produit</span>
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
                  </div>
                  <div className="field-row field-row-3">
                    <label className="field">
                      <span>Prix (DH)</span>
                      <input
                        required
                        inputMode="decimal"
                        value={price}
                        onChange={(event) => setPrice(event.target.value)}
                        placeholder="149,90"
                      />
                    </label>
                    <label className="field">
                      <span>Prix promo (DH)</span>
                      <input
                        name="sale"
                        inputMode="decimal"
                        defaultValue={
                          product?.discountPriceCentimes != null
                            ? (product.discountPriceCentimes / 100).toFixed(2)
                            : ""
                        }
                        placeholder="Facultatif"
                      />
                    </label>
                    <label className="field">
                      <span>Stock</span>
                      <input
                        name="stock"
                        required
                        type="number"
                        min={0}
                        step={1}
                        defaultValue={product?.stockQuantity ?? 1}
                        disabled={Boolean(product?.variants.length)}
                      />
                    </label>
                  </div>
                  {Boolean(product?.variants.length) && (
                    <p className="field-help">
                      Ce produit a des variantes : le stock est géré par
                      variante.
                    </p>
                  )}
                </section>

                <section className="admin-card">
                  <h2 className="editor-title">3. Description</h2>
                  <label className="field">
                    <span>Résumé (affiché sur la carte produit)</span>
                    <textarea
                      name="shortDescription"
                      rows={2}
                      maxLength={500}
                      defaultValue={product?.shortDescription ?? ""}
                      placeholder="Une phrase courte."
                    />
                  </label>
                  <label className="field">
                    <span>Description complète</span>
                    <textarea
                      name="description"
                      required
                      rows={5}
                      maxLength={20000}
                      defaultValue={product?.description ?? ""}
                      placeholder="Matériaux, dimensions, utilisation…"
                    />
                  </label>
                </section>

                <details className="admin-card editor-more">
                  <summary>Plus d’options (marque, référence, détails)</summary>
                  <div className="field-row">
                    <label className="field">
                      <span>Marque</span>
                      <input
                        name="brand"
                        maxLength={100}
                        defaultValue={product?.brand ?? ""}
                        placeholder="Facultatif"
                      />
                    </label>
                    <label className="field">
                      <span>Référence (SKU)</span>
                      <input
                        required
                        pattern="[A-Za-z0-9][A-Za-z0-9._\-]{0,79}"
                        maxLength={80}
                        value={sku}
                        onChange={(event) => {
                          setSku(event.target.value);
                          setSkuTouched(true);
                        }}
                      />
                    </label>
                  </div>
                  <label className="field">
                    <span>Adresse de la page</span>
                    <input
                      required
                      value={slug}
                      onChange={(event) => setSlug(event.target.value)}
                      pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      maxLength={160}
                    />
                  </label>
                  <label className="field">
                    <span>Compatibilité (séparée par des virgules)</span>
                    <input
                      name="compatibility"
                      defaultValue={product?.compatibility.join(", ") ?? ""}
                      placeholder="ex. Nespresso Original"
                    />
                  </label>
                  <div className="field-row field-row-3">
                    <label className="field">
                      <span>Poids (g)</span>
                      <input
                        name="weight"
                        type="number"
                        min={1}
                        step={1}
                        defaultValue={product?.weightGrams ?? ""}
                      />
                    </label>
                    <label className="field">
                      <span>Unités par paquet</span>
                      <input
                        name="pack"
                        type="number"
                        min={1}
                        step={1}
                        defaultValue={product?.packQuantity ?? ""}
                      />
                    </label>
                    <label className="field">
                      <span>Torréfaction</span>
                      <select name="roast" defaultValue={product?.roast ?? ""}>
                        <option value="">—</option>
                        <option value="light">Légère</option>
                        <option value="medium">Moyenne</option>
                        <option value="medium-dark">Moyenne-forte</option>
                        <option value="dark">Forte</option>
                      </select>
                    </label>
                  </div>
                  <div className="editor-flags">
                    <label>
                      <input
                        type="checkbox"
                        name="featured"
                        defaultChecked={product?.isFeatured ?? false}
                      />
                      Mis en avant
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        name="bestseller"
                        defaultChecked={product?.isBestSeller ?? false}
                      />
                      Meilleure vente
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        name="new"
                        defaultChecked={product?.isNewArrival ?? true}
                      />
                      Nouveauté
                    </label>
                  </div>
                </details>
              </div>

              <aside className="editor-side">
                <section className="admin-card editor-publish">
                  <h2 className="editor-title">Visibilité</h2>
                  <div className="status-choice">
                    <label className={status === "active" ? "is-on" : ""}>
                      <input
                        type="radio"
                        name="status-choice"
                        checked={status === "active"}
                        onChange={() => setStatus("active")}
                      />
                      <Check size={18} />
                      <span>
                        <strong>Publié</strong>
                        <small>Visible dans la boutique</small>
                      </span>
                    </label>
                    <label className={status === "draft" ? "is-on" : ""}>
                      <input
                        type="radio"
                        name="status-choice"
                        checked={status === "draft"}
                        onChange={() => setStatus("draft")}
                      />
                      <EyeOff size={18} />
                      <span>
                        <strong>Brouillon</strong>
                        <small>Masqué, à terminer plus tard</small>
                      </span>
                    </label>
                    {id && (
                      <label className={status === "archived" ? "is-on" : ""}>
                        <input
                          type="radio"
                          name="status-choice"
                          checked={status === "archived"}
                          onChange={() => setStatus("archived")}
                        />
                        <X size={18} />
                        <span>
                          <strong>Archivé</strong>
                          <small>Retiré de la boutique</small>
                        </span>
                      </label>
                    )}
                  </div>
                  <div className="editor-preview">
                    {images[0] ? (
                      <img src={images[0].url} alt="" />
                    ) : (
                      <span className="editor-preview-empty">
                        <ImagePlus size={22} />
                      </span>
                    )}
                    <div>
                      <strong>{name || "Nom du produit"}</strong>
                      <span>{pricePreview}</span>
                    </div>
                  </div>
                  <button type="submit" className="admin-button editor-save">
                    <Save size={18} />
                    {busy
                      ? "Enregistrement…"
                      : uploading
                        ? "Envoi des photos…"
                        : status === "active"
                          ? "Enregistrer et publier"
                          : "Enregistrer"}
                  </button>
                  {id && product?.status === "active" && (
                    <a
                      href={`/products/${product.slug}`}
                      target="_blank"
                      rel="noopener"
                      className="admin-link editor-view"
                    >
                      Voir dans la boutique
                    </a>
                  )}
                </section>
                <p className="field-help">
                  <Plus size={14} /> Un produit publié doit avoir une photo et
                  une catégorie.
                </p>
              </aside>
            </div>
          </fieldset>
        </form>
      )}
    </div>
  );
}
