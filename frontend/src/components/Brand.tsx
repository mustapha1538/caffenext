import { Link } from "react-router-dom";
export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      className={`brand ${light ? "brand-light" : ""}`}
      aria-label="Accueil MACHINEXT"
    >
      <span>
        machi
        <span className="brand-next">
          next<span className="brand-dot">.</span>
        </span>
      </span>
      <small>LE CAFÉ, EN TOUTE SIMPLICITÉ.</small>
    </Link>
  );
}
