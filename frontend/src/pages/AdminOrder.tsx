import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Ban,
  CalendarClock,
  Check,
  Clock,
  PackageCheck,
  RefreshCw,
  Save,
  Trash2,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { OrderView, statusLabel } from "../components/OrderView";
import { api } from "../services/api";
import type { OrderDetails, OrderStatus } from "../types/orders";
import "../admin-status.css";

// Every status can be picked freely, forwards or back.
const tiles: { status: OrderStatus; label: string; icon: LucideIcon }[] = [
  { status: "pending", label: "En attente", icon: Clock },
  { status: "confirmed", label: "Confirmée", icon: Check },
  { status: "processing", label: "En préparation", icon: Wrench },
  { status: "shipped", label: "Expédiée", icon: Truck },
  { status: "postponed", label: "Reportée", icon: CalendarClock },
  { status: "delivered", label: "Livrée", icon: PackageCheck },
  { status: "cancelled", label: "Annulée", icon: Ban },
];

export function AdminOrder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [selected, setSelected] = useState<OrderStatus | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);
  const [note, setNote] = useState("");
  const [cashConfirmed, setCashConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    api<{ order: OrderDetails }>(`/admin/orders/${id}`, {
      signal: controller.signal,
    })
      .then((result) => {
        setOrder(result.order);
        setSelected(result.order.status);
        setCashConfirmed(false);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, [id, reload]);
  async function send(body: Record<string, unknown>, success: string) {
    if (!order) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await api<{ order: OrderDetails }>(`/admin/orders/${id}`, {
        method: "PATCH",
        body: { expectedVersion: order.version, note, ...body },
      });
      setOrder(result.order);
      setSelected(result.order.status);
      setCashConfirmed(false);
      setNote("");
      setMessage(success);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function save(event: FormEvent) {
    event.preventDefault();
    if (!order || !selected || selected === order.status) return;
    if (
      selected === "cancelled" &&
      !window.confirm(
        "Annuler cette commande ? Les articles seront remis en stock.",
      )
    )
      return;
    if (
      order.status === "cancelled" &&
      !window.confirm(
        "Réactiver cette commande ? Les articles seront de nouveau retirés du stock.",
      )
    )
      return;
    void send(
      { status: selected },
      `Statut enregistré : ${statusLabel[selected]}.`,
    );
  }
  function recordCash() {
    void send({ markCashCollected: true }, "Paiement en espèces enregistré.");
  }
  async function remove() {
    if (!order) return;
    setBusy(true);
    setError("");
    try {
      await api(`/admin/orders/${id}`, {
        method: "DELETE",
        body: { expectedVersion: order.version, confirm: true },
      });
      navigate("/admin/orders", {
        replace: true,
        state: { deleted: order.orderNumber },
      });
    } catch (error) {
      setError((error as Error).message);
      setBusy(false);
      setDeleting(false);
    }
  }
  const changed = Boolean(order && selected && selected !== order.status);
  const returnsStock =
    order &&
    ["pending", "confirmed", "processing", "postponed"].includes(order.status);
  return (
    <section className="admin-page order-detail-page">
      <Link className="admin-back" to="/admin/orders">
        <ArrowLeft size={16} />
        Toutes les commandes
      </Link>
      {error && (
        <p className="admin-alert" role="alert">
          {error}{" "}
          <button
            className="admin-link"
            onClick={() => setReload((value) => value + 1)}
          >
            <RefreshCw size={14} />
            Recharger
          </button>
        </p>
      )}
      {message && (
        <p className="admin-success" role="status">
          <Check size={18} />
          {message}
        </p>
      )}
      {!order && !error && (
        <div className="admin-loading" role="status">
          <span className="spinner" /> Chargement de la commande…
        </div>
      )}
      {order && (
        <>
          <form className="admin-card status-panel" onSubmit={save}>
            <h2>Statut de la commande</h2>
            <div
              className="status-tiles"
              role="radiogroup"
              aria-label="Statut de la commande"
            >
              {tiles.map((tile) => (
                <button
                  key={tile.status}
                  type="button"
                  role="radio"
                  aria-checked={selected === tile.status}
                  className={`status-tile tile-${tile.status} ${selected === tile.status ? "is-selected" : ""}`}
                  onClick={() => setSelected(tile.status)}
                  disabled={busy}
                >
                  <tile.icon size={18} />
                  <span>{tile.label}</span>
                  {order.status === tile.status && (
                    <small className="status-current">Actuel</small>
                  )}
                </button>
              ))}
            </div>
            <input
              className="status-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={1000}
              disabled={busy}
              placeholder={
                selected === "postponed"
                  ? "Note : ex. livraison reportée à samedi (facultatif)"
                  : "Note pour le suivi de la commande (facultatif)"
              }
              aria-label="Note pour le suivi de la commande"
            />
            <button
              type="submit"
              className="status-save"
              disabled={busy || !changed}
            >
              <Save size={18} />
              {busy
                ? "Enregistrement…"
                : changed
                  ? `Enregistrer : ${statusLabel[selected!]}`
                  : "Choisissez un nouveau statut"}
            </button>
            {order.status === "delivered" &&
              order.paymentStatus === "unpaid" && (
                <div className="cash-collection-form">
                  <label className="editor-flags">
                    <input
                      type="checkbox"
                      checked={cashConfirmed}
                      onChange={(event) =>
                        setCashConfirmed(event.target.checked)
                      }
                      disabled={busy}
                    />
                    Je confirme que le paiement en espèces a bien été reçu.
                  </label>
                  <button
                    type="button"
                    className="admin-button"
                    onClick={recordCash}
                    disabled={busy || !cashConfirmed}
                  >
                    Enregistrer le paiement reçu
                  </button>
                </div>
              )}
            {order.paymentStatus === "paid" && (
              <p className="status-paid">
                <Check size={16} /> Paiement en espèces reçu.
              </p>
            )}
            <div className="order-delete-zone">
              {deleting ? (
                <div className="order-delete-confirm" role="alertdialog">
                  <p>
                    <strong>
                      Supprimer définitivement la commande {order.orderNumber} ?
                    </strong>{" "}
                    Elle ne pourra pas être récupérée.
                    {returnsStock
                      ? " Ses articles seront remis en stock."
                      : " Le stock ne sera pas modifié."}
                  </p>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="order-action order-action-danger"
                      onClick={() => void remove()}
                      disabled={busy}
                    >
                      <Trash2 size={17} />
                      {busy ? "Suppression…" : "Oui, supprimer définitivement"}
                    </button>
                    <button
                      type="button"
                      className="admin-button admin-button-ghost"
                      onClick={() => setDeleting(false)}
                      disabled={busy}
                    >
                      Garder la commande
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="order-delete-link"
                  onClick={() => setDeleting(true)}
                  disabled={busy}
                >
                  <Trash2 size={16} />
                  Supprimer cette commande
                </button>
              )}
            </div>
          </form>
          <OrderView order={order} />
        </>
      )}
    </section>
  );
}
