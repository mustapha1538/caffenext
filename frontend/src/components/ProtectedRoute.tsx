import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth";
export function ProtectedRoute() {
  const { user, loading, error, refresh } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <div className="page-status" role="status">
        <span className="spinner" /> Vérification de votre session…
      </div>
    );
  if (error)
    return (
      <div className="page-status" role="alert">
        <h1>Impossible de vérifier votre compte.</h1>
        <p>{error}</p>
        <button className="button button-brown" onClick={() => void refresh()}>
          Réessayer
        </button>
      </div>
    );
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
