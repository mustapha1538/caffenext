import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  MapPin,
  Package,
  Phone,
  PlusCircle,
  RefreshCw,
  Trophy,
} from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/auth";
import { formatMad } from "../utils/money";
import { formatOrderDate } from "../utils/checkout";

interface DashboardData {
  pendingCount: number;
  pending: {
    id: string;
    orderNumber: string;
    createdAt: string;
    customerName: string;
    phone: string;
    city: string;
    totalCentimes: number;
    itemCount: number;
  }[];
  revenue: {
    days: { date: string; totalCentimes: number; orders: number }[];
    totalCentimes: number;
    orders: number;
  };
  bestSellers: {
    productId: string;
    variantId: string | null;
    name: string;
    variantName: string | null;
    slug: string;
    image: { url: string; alt: string } | null;
    quantity: number;
    revenueCentimes: number;
  }[];
}

export function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    api<DashboardData>("/admin/dashboard", { signal: controller.signal })
      .then(setData)
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, [reload]);
  return (
    <div className="admin-page">
      <header className="admin-page-top">
        <div>
          <h1>Bonjour {user?.name.split(" ")[0]}</h1>
          <p>Voici ce qui se passe dans votre boutique.</p>
        </div>
        <div className="admin-top-actions">
          <button
            type="button"
            className="admin-button admin-button-ghost"
            onClick={() => setReload((value) => value + 1)}
          >
            <RefreshCw size={17} />
            Actualiser
          </button>
          <Link to="/admin/products/new" className="admin-button">
            <PlusCircle size={18} />
            Ajouter un produit
          </Link>
        </div>
      </header>
      {error && (
        <p className="admin-alert" role="alert">
          {error}
        </p>
      )}
      {!data && !error && (
        <div className="admin-loading" role="status">
          <span className="spinner" /> Chargement du tableau de bord…
        </div>
      )}
      {data && (
        <>
          <div className="admin-stats">
            <Stat
              label="Commandes en attente"
              value={String(data.pendingCount)}
              accent={data.pendingCount > 0}
            />
            <Stat
              label="Chiffre d’affaires (30 jours)"
              value={formatMad(data.revenue.totalCentimes)}
            />
            <Stat
              label="Commandes (30 jours)"
              value={String(data.revenue.orders)}
            />
          </div>
          <PendingOrders data={data} />
          <RevenueChart days={data.revenue.days} />
          <BestSellers items={data.bestSellers} />
        </>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className={`admin-stat ${accent ? "is-accent" : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function PendingOrders({ data }: { data: DashboardData }) {
  return (
    <section className="admin-card">
      <div className="admin-card-head">
        <h2>
          <Clock size={20} />
          Commandes en attente
          <span className="admin-count">{data.pendingCount}</span>
        </h2>
        <Link to="/admin/orders" className="admin-link">
          Toutes les commandes <ArrowRight size={16} />
        </Link>
      </div>
      {!data.pending.length ? (
        <p className="admin-empty">
          Aucune commande en attente. Les nouvelles commandes apparaîtront ici.
        </p>
      ) : (
        <ul className="pending-list">
          {data.pending.slice(0, 6).map((order) => (
            <li key={order.id}>
              <div className="pending-main">
                <strong>{order.customerName}</strong>
                <span className="pending-meta">
                  <a href={`tel:${order.phone}`}>
                    <Phone size={15} />
                    {order.phone}
                  </a>
                  <span>
                    <MapPin size={15} />
                    {order.city}
                  </span>
                </span>
                <small>
                  {order.orderNumber} · {formatOrderDate(order.createdAt)} ·{" "}
                  {order.itemCount} article(s)
                </small>
              </div>
              <strong className="pending-total">
                {formatMad(order.totalCentimes)}
              </strong>
              <Link to={`/admin/orders/${order.id}`} className="admin-button">
                Traiter
                <ArrowRight size={16} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data.pendingCount > Math.min(6, data.pending.length) && (
        <p className="admin-more">
          {data.pendingCount - Math.min(6, data.pending.length)} autre(s) commande(s) en
          attente dans <Link to="/admin/orders">Commandes</Link>.
        </p>
      )}
    </section>
  );
}

const dayLabel = new Intl.DateTimeFormat("fr-MA", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
function labelOf(date: string) {
  return dayLabel.format(new Date(`${date}T12:00:00Z`));
}
function compactMad(centimes: number) {
  const value = centimes / 100;
  return value >= 1000
    ? `${new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 1 }).format(value / 1000)} k DH`
    : `${Math.round(value)} DH`;
}
function niceMax(value: number) {
  if (value <= 0) return 10000;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * magnitude >= value) ?? 10;
  return step * magnitude;
}

function RevenueChart({ days }: { days: DashboardData["revenue"]["days"] }) {
  const [active, setActive] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const width = 900;
  const height = 260;
  const left = 64;
  const bottom = 30;
  const top = 12;
  const plotWidth = width - left - 8;
  const plotHeight = height - top - bottom;
  const max = niceMax(Math.max(...days.map((day) => day.totalCentimes)));
  const slot = plotWidth / days.length;
  const barWidth = Math.min(20, slot - 4);
  const total = days.reduce((sum, day) => sum + day.totalCentimes, 0);
  const ticks = [0, max / 2, max];
  const hovered = active === null ? null : days[active];
  return (
    <section className="admin-card">
      <div className="admin-card-head">
        <div>
          <h2>Chiffre d’affaires — 30 derniers jours</h2>
          <p className="admin-card-sub">
            Commandes non annulées, par jour · total{" "}
            <strong>{formatMad(total)}</strong>
          </p>
        </div>
        <button
          type="button"
          className="admin-link"
          onClick={() => setTable(!table)}
          aria-pressed={table}
        >
          {table ? "Voir le graphique" : "Voir en tableau"}
        </button>
      </div>
      {table ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Jour</th>
                <th>Commandes</th>
                <th>Montant</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((day) => (
                <tr key={day.date}>
                  <td>{labelOf(day.date)}</td>
                  <td>{day.orders}</td>
                  <td>{formatMad(day.totalCentimes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="revenue-chart" onMouseLeave={() => setActive(null)}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`Chiffre d’affaires par jour sur 30 jours, total ${formatMad(total)}`}
          >
            {ticks.map((tick) => {
              const y = top + plotHeight - (tick / max) * plotHeight;
              return (
                <g key={tick}>
                  <line
                    x1={left}
                    x2={width - 8}
                    y1={y}
                    y2={y}
                    className={tick === 0 ? "chart-baseline" : "chart-grid"}
                  />
                  <text
                    x={left - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="chart-axis"
                  >
                    {compactMad(tick)}
                  </text>
                </g>
              );
            })}
            {days.map((day, index) => {
              const x = left + index * slot + (slot - barWidth) / 2;
              const barHeight = (day.totalCentimes / max) * plotHeight;
              const y = top + plotHeight - barHeight;
              const r = Math.min(4, barHeight);
              return (
                <g key={day.date}>
                  {barHeight > 0 && (
                    <path
                      className={`chart-bar ${active === index ? "is-active" : ""}`}
                      d={`M${x},${top + plotHeight} V${y + r} Q${x},${y} ${x + r},${y} H${x + barWidth - r} Q${x + barWidth},${y} ${x + barWidth},${y + r} V${top + plotHeight} Z`}
                    />
                  )}
                  {(index % 5 === 0 || index === days.length - 1) && (
                    <text
                      x={left + index * slot + slot / 2}
                      y={height - 8}
                      textAnchor="middle"
                      className="chart-axis"
                    >
                      {labelOf(day.date)}
                    </text>
                  )}
                  <rect
                    x={left + index * slot}
                    y={top}
                    width={slot}
                    height={plotHeight}
                    fill="transparent"
                    onMouseEnter={() => setActive(index)}
                    onFocus={() => setActive(index)}
                    onBlur={() => setActive(null)}
                    tabIndex={0}
                    aria-label={`${labelOf(day.date)} : ${formatMad(day.totalCentimes)}, ${day.orders} commande(s)`}
                  />
                </g>
              );
            })}
          </svg>
          {hovered && active !== null && (
            <div
              className="chart-tooltip"
              style={{
                left: `${((left + active * slot + slot / 2) / width) * 100}%`,
              }}
            >
              <strong>{labelOf(hovered.date)}</strong>
              <span>{formatMad(hovered.totalCentimes)}</span>
              <small>{hovered.orders} commande(s)</small>
            </div>
          )}
          {total === 0 && (
            <p className="chart-empty">
              Pas encore de ventes sur cette période.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function BestSellers({ items }: { items: DashboardData["bestSellers"] }) {
  const top = items[0]?.quantity ?? 0;
  return (
    <section className="admin-card">
      <div className="admin-card-head">
        <h2>
          <Trophy size={20} />
          Meilleures ventes
        </h2>
        <Link to="/admin/products" className="admin-link">
          Gérer les produits <ArrowRight size={16} />
        </Link>
      </div>
      {!items.length ? (
        <p className="admin-empty">
          Les produits les plus vendus apparaîtront ici après vos premières
          commandes.
        </p>
      ) : (
        <ol className="best-list">
          {items.map((item, index) => (
            <li key={`${item.productId}:${item.variantId}`}>
              <span className="best-rank">{index + 1}</span>
              {item.image ? (
                <img src={item.image.url} alt="" />
              ) : (
                <span className="best-placeholder">
                  <Package size={20} />
                </span>
              )}
              <div className="best-info">
                <strong>
                  {item.name}
                  {item.variantName ? ` · ${item.variantName}` : ""}
                </strong>
                <span className="best-meter" aria-hidden="true">
                  <span style={{ width: `${(item.quantity / top) * 100}%` }} />
                </span>
              </div>
              <div className="best-numbers">
                <strong>{item.quantity} vendu(s)</strong>
                <small>{formatMad(item.revenueCentimes)}</small>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
