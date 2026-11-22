import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../context/auth";
import { api } from "../services/api";
export function Account({ admin = false }: { admin?: boolean }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [verified, setVerified] = useState(false);
  const [accessError, setAccessError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!admin) return;
    const controller = new AbortController();
    api("/admin/access", { signal: controller.signal })
      .then(() => setVerified(true))
      .catch((error) => {
        if (error.name !== "AbortError") setAccessError(error.message);
      });
    return () => controller.abort();
  }, [admin]);
  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await logout();
      navigate("/");
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (admin && !verified) {
    return (
      <section className="page-status" role={accessError ? "alert" : "status"}>
        <ShieldCheck size={32} />
        <h1>
          {accessError
            ? "Accès réservé aux administrateurs."
            : "Vérification de l’accès administrateur…"}
        </h1>
        <p>
          {accessError || "Vérification de votre compte auprès de la boutique."}
        </p>
        {accessError && (
          <Link to="/" className="button button-brown">
            Retour à la boutique
          </Link>
        )}
      </section>
    );
  }
  return (
    <section className="wrap account-page">
      <span className="eyebrow">
        {admin ? "ESPACE ADMINISTRATEUR" : "VOTRE ESPACE"}
      </span>
      <h1>
        Bonjour, <em>{user?.name.split(" ")[0]}.</em>
      </h1>
      <p>
        {admin
          ? "Votre boutique MACHINEXT se gère ici."
          : "Bienvenue dans votre compte MACHINEXT."}
      </p>
      <div className="account-grid">
        <article className="account-card">
          <UserRound size={26} />
          <h2>Votre profil</h2>
          <dl>
            <dt>Nom</dt>
            <dd>{user?.name}</dd>
            <dt>E-mail</dt>
            <dd>{user?.email}</dd>
            <dt>Compte</dt>
            <dd>{user?.role === "admin" ? "Administrateur" : "Client"}</dd>
          </dl>
          <button
            className="button button-outline"
            onClick={signOut}
            disabled={busy}
          >
            <LogOut size={17} />
            {busy ? "Déconnexion…" : "Se déconnecter"}
          </button>
        </article>
        <article className="account-card account-next">
          <ShieldCheck size={28} />
          <h2>
            {admin
              ? verified
                ? "Accès administrateur vérifié."
                : error
                  ? "L’accès n’a pas pu être vérifié."
                  : "Vérification de votre accès…"
              : "Bienvenue."}
          </h2>
          <p>
            {admin
              ? "Ajoutez des produits et des photos, gérez les prix, le stock et les commandes des clients."
              : "Consultez vos commandes et suivez-les jusqu’à la livraison."}
          </p>
          <Link
            className="text-link"
            to={
              admin
                ? "/admin/products"
                : user?.role === "admin"
                  ? "/admin"
                  : "/shop"
            }
          >
            {admin
              ? "Gérer les produits et photos"
              : user?.role === "admin"
                ? "Espace administrateur"
                : "Voir les produits"}
            <ArrowUpRight size={17} />
          </Link>
          <Link
            className="text-link account-orders-link"
            to={admin ? "/admin/orders" : "/account/orders"}
          >
            {admin ? "Gérer les commandes clients" : "Voir mes commandes"}
            <ArrowUpRight size={17} />
          </Link>
        </article>
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </section>
  );
}
