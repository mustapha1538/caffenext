import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
export function AdminGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api("/admin/access", { signal: controller.signal })
      .then(() => setState("ready"))
      .catch((error) => {
        if (error.name !== "AbortError") {
          setError(error.message);
          setState("error");
        }
      });
    return () => controller.abort();
  }, []);
  if (state !== "ready")
    return (
      <section
        className="page-status"
        role={state === "error" ? "alert" : "status"}
      >
        <h1>
          {state === "error"
            ? "Accès réservé aux administrateurs."
            : "Vérification de votre accès…"}
        </h1>
        <p>{error}</p>
        {state === "error" && (
          <Link to="/login" className="button button-brown">
            Connexion administrateur
          </Link>
        )}
      </section>
    );
  return <>{children}</>;
}
