import { Link } from "react-router-dom";
export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      className={`brand ${light ? "brand-light" : ""}`}
      aria-label="CAFFENEXT home"
    >
      <span>
        caffe
        <span className="brand-next">
          next<span className="brand-dot">.</span>
        </span>
      </span>
      <small>YOUR NEXT GREAT CUP.</small>
    </Link>
  );
}
