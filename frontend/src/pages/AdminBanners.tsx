import { useEffect, useState, type ChangeEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  ImagePlus,
  Save,
  Trash2,
} from "lucide-react";
import { api } from "../services/api";
import { prepareProductPhoto } from "../utils/images";
import { categories } from "../data/categories";
import "../admin-banners.css";

interface Banner {
  url: string;
  alt: string;
  link: string;
}
const linkChoices = [
  { value: "", label: "Aucun lien" },
  ...categories.map((category) => ({
    value: `/shop?group=${category.key}`,
    label: `Rayon : ${category.short}`,
  })),
];

// Banners for the home page carousel: up to 6 images, in display order.
export function AdminBanners() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api<{ banners: Banner[] }>("/admin/banners", { signal: controller.signal })
      .then((data) => {
        setBanners(data.banners);
        setReady(true);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, []);
  function change(next: Banner[]) {
    setBanners(next);
    setDirty(true);
    setMessage("");
  }
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    if (banners.length + files.length > 6) {
      setError("6 bannières maximum.");
      return;
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      setError("Chaque image doit faire 5 Mo maximum.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = new FormData();
      for (const file of files)
        data.append(
          "images",
          await prepareProductPhoto(file, 2400),
          "banner.webp",
        );
      const result = await api<{ images: { url: string }[] }>(
        "/admin/uploads?purpose=banner",
        { method: "POST", body: data },
      );
      change([
        ...banners,
        ...result.images.map((image) => ({
          url: image.url,
          alt: "",
          link: `/shop?group=${categories[0].key}`,
        })),
      ]);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function move(index: number, step: number) {
    const next = [...banners];
    const [item] = next.splice(index, 1);
    next.splice(index + step, 0, item!);
    change(next);
  }
  function update(index: number, field: "alt" | "link", value: string) {
    change(
      banners.map((banner, position) =>
        position === index ? { ...banner, [field]: value } : banner,
      ),
    );
  }
  async function save() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await api<{ banners: Banner[] }>("/admin/banners", {
        method: "PUT",
        body: { banners },
      });
      setBanners(result.banners);
      setDirty(false);
      setMessage(
        result.banners.length
          ? "Bannières enregistrées. Elles sont visibles sur la page d’accueil."
          : "Aucune bannière : la page d’accueil affiche les diapositives par défaut.",
      );
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="admin-page">
      <header className="admin-page-top">
        <div>
          <h1>Bannières</h1>
          <p>
            Les images qui défilent en haut de la page d’accueil (6 maximum).
          </p>
        </div>
        <div className="admin-top-actions">
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className="admin-button admin-button-ghost"
          >
            <ExternalLink size={17} />
            Voir l’accueil
          </a>
          <button
            type="button"
            className="admin-button banner-save"
            onClick={() => void save()}
            disabled={busy || !dirty}
          >
            <Save size={18} />
            {busy ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </header>
      {error && (
        <p className="admin-alert" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="admin-success" role="status">
          <Check size={18} />
          {message}
        </p>
      )}
      {dirty && !message && (
        <p className="banner-unsaved">
          Modifications non enregistrées : cliquez sur « Enregistrer ».
        </p>
      )}
      {!ready && !error && (
        <div className="admin-loading" role="status">
          <span className="spinner" /> Chargement…
        </div>
      )}
      {ready && (
        <>
          <div className="banner-list">
            {banners.map((banner, index) => (
              <article className="admin-card banner-item" key={banner.url}>
                <div className="banner-preview">
                  <img
                    src={banner.url}
                    alt={banner.alt || `Bannière ${index + 1}`}
                  />
                  <span className="banner-number">{index + 1}</span>
                </div>
                <div className="banner-fields">
                  <label className="field">
                    <span>Lien au clic</span>
                    <select
                      value={
                        linkChoices.some(
                          (choice) => choice.value === banner.link,
                        )
                          ? banner.link
                          : "__custom"
                      }
                      onChange={(event) =>
                        update(
                          index,
                          "link",
                          event.target.value === "__custom"
                            ? "/"
                            : event.target.value,
                        )
                      }
                      disabled={busy}
                    >
                      {linkChoices.map((choice) => (
                        <option key={choice.value} value={choice.value}>
                          {choice.label}
                        </option>
                      ))}
                      <option value="__custom">
                        Autre page de la boutique…
                      </option>
                    </select>
                  </label>
                  {!linkChoices.some(
                    (choice) => choice.value === banner.link,
                  ) && (
                    <label className="field">
                      <span>Adresse de la page (commence par « / »)</span>
                      <input
                        value={banner.link}
                        onChange={(event) =>
                          update(index, "link", event.target.value)
                        }
                        placeholder="/products/nom-du-produit"
                        maxLength={300}
                        disabled={busy}
                      />
                    </label>
                  )}
                  <label className="field">
                    <span>Description de l’image (pour l’accessibilité)</span>
                    <input
                      value={banner.alt}
                      onChange={(event) =>
                        update(index, "alt", event.target.value)
                      }
                      placeholder="ex. Promotion machines Krups"
                      maxLength={200}
                      disabled={busy}
                    />
                  </label>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="admin-icon-button"
                      onClick={() => move(index, -1)}
                      disabled={busy || index === 0}
                      aria-label="Monter"
                      title="Monter"
                    >
                      <ArrowUp size={17} />
                    </button>
                    <button
                      type="button"
                      className="admin-icon-button"
                      onClick={() => move(index, 1)}
                      disabled={busy || index === banners.length - 1}
                      aria-label="Descendre"
                      title="Descendre"
                    >
                      <ArrowDown size={17} />
                    </button>
                    <button
                      type="button"
                      className="order-delete-link"
                      onClick={() =>
                        change(
                          banners.filter((_, position) => position !== index),
                        )
                      }
                      disabled={busy}
                    >
                      <Trash2 size={16} />
                      Retirer
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {banners.length < 6 && (
            <label className="photo-add banner-add">
              <ImagePlus size={30} />
              <strong>
                {busy ? "Envoi en cours…" : "Ajouter une bannière"}
              </strong>
              <span>
                Image large, idéalement 1920 × 840 pixels (JPG, PNG, WebP ou
                AVIF, 5 Mo max).
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={upload}
                disabled={busy}
                aria-label="Ajouter une bannière"
              />
            </label>
          )}
          {!banners.length && (
            <p className="field-help banner-hint">
              Sans bannière, la page d’accueil affiche 4 diapositives par défaut
              : accueil, livraison gratuite, rayons et paiement à la livraison.
            </p>
          )}
        </>
      )}
    </div>
  );
}
