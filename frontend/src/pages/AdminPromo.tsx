import { useEffect, useState, type FormEvent } from "react";
import { Check, ExternalLink, Package, Save, X } from "lucide-react";
import { api } from "../services/api";
import type { Product } from "../types";
import { formatMad } from "../utils/money";
import "../admin-banners.css";

interface PromoState {
  slug: string | null;
  product: Product | null;
  fallback: Product | null;
}

// Choose the home page "Produit promotionnel" by pasting a product link.
export function AdminPromo() {
  const [state, setState] = useState<PromoState | null>(null);
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api<PromoState>("/admin/promo", { signal: controller.signal })
      .then((data) => {
        setState(data);
        setLink(
          data.slug ? `${window.location.origin}/products/${data.slug}` : "",
        );
      })
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, []);
  async function save(value: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const data = await api<PromoState>("/admin/promo", {
        method: "PUT",
        body: { link: value.trim() },
      });
      setState(data);
      setLink(
        data.slug ? `${window.location.origin}/products/${data.slug}` : "",
      );
      setMessage(
        data.slug
          ? "Produit promotionnel enregistré. Il est affiché sur la page d’accueil."
          : "Aucun produit choisi : la page d’accueil affiche le produit le plus récent.",
      );
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    void save(link);
  }
  const shown = state?.product ?? state?.fallback ?? null;
  return (
    <div className="admin-page">
      <header className="admin-page-top">
        <div>
          <h1>Promo</h1>
          <p>
            Choisissez le produit affiché dans « Produit promotionnel » sur la
            page d’accueil.
          </p>
        </div>
        <a
          href="/"
          target="_blank"
          rel="noopener"
          className="admin-button admin-button-ghost"
        >
          <ExternalLink size={17} />
          Voir l’accueil
        </a>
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
      {!state && !error && (
        <div className="admin-loading" role="status">
          <span className="spinner" /> Chargement…
        </div>
      )}
      {state && (
        <>
          <form className="admin-card promo-form" onSubmit={submit}>
            <label className="field">
              <span>Lien du produit</span>
              <input
                value={link}
                onChange={(event) => setLink(event.target.value)}
                placeholder="http://localhost:5173/products/nom-du-produit"
                maxLength={500}
                disabled={busy}
              />
            </label>
            <p className="field-help">
              Ouvrez le produit dans la boutique, copiez l’adresse en haut du
              navigateur, puis collez-la ici.
            </p>
            <div className="row-actions promo-actions">
              <button
                type="submit"
                className="admin-button banner-save"
                disabled={busy || !link.trim()}
              >
                <Save size={18} />
                {busy ? "Enregistrement…" : "Enregistrer"}
              </button>
              {state.slug && (
                <button
                  type="button"
                  className="admin-button admin-button-ghost"
                  onClick={() => void save("")}
                  disabled={busy}
                >
                  <X size={17} />
                  Retirer le choix
                </button>
              )}
            </div>
          </form>
          <section className="admin-card">
            <h2>Actuellement sur la page d’accueil</h2>
            {shown ? (
              <div className="promo-preview">
                {shown.images[0] ? (
                  <img src={shown.images[0].url} alt="" />
                ) : (
                  <span className="product-cell-empty">
                    <Package size={22} />
                  </span>
                )}
                <div>
                  <strong>{shown.name}</strong>
                  <span>{formatMad(shown.displayPriceCentimes)}</span>
                  <small>
                    {state.product
                      ? "Choisi par vous"
                      : "Produit le plus récent (aucun choix enregistré)"}
                  </small>
                </div>
              </div>
            ) : (
              <p className="admin-empty">
                Publiez un produit pour qu’il apparaisse ici.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
