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
            ? "Administrator access required."
            : "Checking administrator access…"}
        </h1>
        <p>{accessError || "Verifying your account with the store."}</p>
        {accessError && (
          <Link to="/account" className="button button-brown">
            Back to your account
          </Link>
        )}
      </section>
    );
  }
  return (
    <section className="wrap account-page">
      <span className="eyebrow">
        {admin ? "ADMINISTRATOR WORKSPACE" : "YOUR COFFEE CORNER"}
      </span>
      <h1>
        Hello, <em>{user?.name.split(" ")[0]}.</em>
      </h1>
      <p>
        {admin
          ? "Your CAFFENEXT store starts here."
          : "Welcome to your CAFFENEXT account."}
      </p>
      <div className="account-grid">
        <article className="account-card">
          <UserRound size={26} />
          <h2>Your profile</h2>
          <dl>
            <dt>Name</dt>
            <dd>{user?.name}</dd>
            <dt>Email</dt>
            <dd>{user?.email}</dd>
            <dt>Account</dt>
            <dd>{user?.role === "admin" ? "Administrator" : "Customer"}</dd>
          </dl>
          <button
            className="button button-outline"
            onClick={signOut}
            disabled={busy}
          >
            <LogOut size={17} />
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </article>
        <article className="account-card account-next">
          <ShieldCheck size={28} />
          <h2>
            {admin
              ? verified
                ? "Administrator access verified."
                : error
                  ? "Access could not be verified."
                  : "Verifying your access…"
              : "Make yourself at home."}
          </h2>
          <p>
            {admin
              ? "Add your products, upload photos, and manage prices and stock. Order management will be added with checkout."
              : "Your account is ready. Order history will become available when checkout opens."}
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
              ? "Manage products & images"
              : user?.role === "admin"
                ? "Administrator workspace"
                : "Explore the collection"}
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
