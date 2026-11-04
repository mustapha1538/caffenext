import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, SlidersHorizontal } from "lucide-react";
import { categories } from "../data/categories";
import { CatalogPreview } from "../components/CatalogPreview";
export function Shop() {
  const [params, setParams] = useSearchParams();
  const active = categories.find(
    (category) => category.key === params.get("group"),
  );
  const query = new URLSearchParams();
  if (active) query.set("group", active.key);
  if (params.get("q")) query.set("q", params.get("q")!.slice(0, 100));
  const sort = ["newest", "price-asc", "price-desc"].includes(
    params.get("sort") ?? "",
  )
    ? params.get("sort")!
    : "newest";
  query.set("sort", sort);
  const page = Math.max(1, Math.min(1000, Number(params.get("page")) || 1));
  query.set("page", String(Math.floor(page)));
  return (
    <div className="wrap shop-page">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <ArrowRight size={12} />
        <span>Shop {active ? `/ ${active.short}` : ""}</span>
      </div>
      <div className="shop-title">
        <span className="eyebrow">FIND YOUR NEXT ESSENTIAL</span>
        <h1>
          {params.get("q")
            ? `Results for “${params.get("q")!.slice(0, 100)}”`
            : (active?.name ?? "Your coffee ritual starts here.")}
        </h1>
        <p>
          {active?.detail ??
            "Accessories, favourite flavours and the tools to make every cup yours."}
        </p>
      </div>
      <div className="shop-toolbar">
        <div className="filter-tabs">
          <Link className={!active ? "active" : ""} to="/shop">
            All essentials
          </Link>
          {categories.map((category) => (
            <Link
              className={active?.key === category.key ? "active" : ""}
              to={`/shop?group=${category.key}`}
              key={category.key}
            >
              {category.short}
            </Link>
          ))}
        </div>
        <label className="sort-label">
          <SlidersHorizontal size={16} />
          <span className="sr-only">Sort products</span>
          <select
            value={sort}
            onChange={(event) => {
              const next = new URLSearchParams(params);
              next.set("sort", event.target.value);
              next.delete("page");
              setParams(next);
            }}
          >
            <option value="newest">Newest arrivals</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </label>
      </div>
      <CatalogPreview query={query.toString()} paginated />
      <p className="shop-note">
        Our catalog is being prepared. Ordering and checkout will open in a
        later step.
      </p>
    </div>
  );
}
