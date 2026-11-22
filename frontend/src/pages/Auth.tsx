import { useState, type FormEvent } from "react";
import { useNavigate, useLocation, Navigate, Link } from "react-router-dom";
import { Eye, EyeOff, LoaderCircle, Lock } from "lucide-react";
import { useAuth } from "../context/auth";
import { Brand } from "../components/Brand";
// Standalone administrator sign-in (no store header or footer).
// Customers never need an account: they order as guests.
export function Auth() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function destination() {
    const from = location.state?.from;
    return typeof from === "string" &&
      ([
        "/admin",
        "/admin/orders",
        "/admin/products",
        "/admin/products/new",
      ].includes(from) ||
        /^\/admin\/orders\/[a-f\d]{24}$/i.test(from) ||
        /^\/admin\/products\/[a-f\d]{24}\/edit$/i.test(from))
      ? from
      : "/admin";
  }
  if (user) return <Navigate to={destination()} replace />;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (new TextEncoder().encode(password).length > 72) {
      setError("Le mot de passe est trop long (72 octets UTF-8 maximum).");
      return;
    }
    setBusy(true);
    try {
      await signIn(String(form.get("email")), password);
      navigate(destination(), { replace: true });
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="admin-login">
      <div className="admin-login-glow" aria-hidden="true" />
      <form
        onSubmit={submit}
        className="admin-login-card"
        aria-label="Connexion administrateur"
      >
        <div className="admin-login-brand">
          <Brand light />
        </div>
        <h1>Administration</h1>
        <p className="admin-login-subtitle">
          Connectez-vous pour gérer MACHINEXT
        </p>
        <label htmlFor="admin-email">E-mail</label>
        <input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          maxLength={254}
          disabled={busy}
        />
        <label htmlFor="admin-password">Mot de passe</label>
        <div className="admin-login-password">
          <input
            id="admin-password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
            minLength={12}
            disabled={busy}
          />
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            aria-label={
              visible ? "Masquer le mot de passe" : "Afficher le mot de passe"
            }
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {error && (
          <p className="admin-login-error" role="alert">
            {error}
          </p>
        )}
        <button className="admin-login-submit" type="submit" disabled={busy}>
          {busy ? (
            <LoaderCircle size={18} className="admin-login-spin" />
          ) : (
            <Lock size={18} />
          )}
          Se connecter
        </button>
        <Link to="/" className="admin-login-back">
          ← Retour à la boutique
        </Link>
      </form>
    </main>
  );
}
