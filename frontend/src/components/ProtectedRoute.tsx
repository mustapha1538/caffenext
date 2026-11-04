import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth";
export function ProtectedRoute() {
  const { user, loading, error, refresh } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <div className="page-status" role="status">
        <span className="spinner" /> Checking your session…
      </div>
    );
  if (error)
    return (
      <div className="page-status" role="alert">
        <h1>We couldn’t check your account.</h1>
        <p>{error}</p>
        <button className="button button-brown" onClick={() => void refresh()}>
          Try again
        </button>
      </div>
    );
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
