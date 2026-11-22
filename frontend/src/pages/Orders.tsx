import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { Package, ArrowRight, RefreshCw } from "lucide-react";
import { api } from "../services/api";
import type { OrderList, OrderDetails } from "../types/orders";
import { formatMad } from "../utils/money";
import { formatOrderDate } from "../utils/checkout";
import { OrderView, statusLabel } from "../components/OrderView";
export function Orders({ admin = false }: { admin?: boolean }) {
  return admin ? <OrderListPage admin /> : <OrderListPage />;
}
function OrderListPage({ admin = false }: { admin?: boolean }) {
  const [params, setParams] = useSearchParams();
  const deleted = useLocation().state?.deleted as string | undefined;
  const page = Math.max(
    1,
    Math.min(1000, Math.floor(Number(params.get("page")) || 1)),
  );
  const [data, setData] = useState<OrderList | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setData(null);
    api<OrderList>(`${admin ? "/admin" : ""}/orders?page=${page}`, {
      signal: controller.signal,
    })
      .then(setData)
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, [page, admin, reload]);
  return (
    <section
      className={admin ? "admin-page order-list-page" : "wrap order-list-page"}
    >
      {admin && deleted && (
        <p className="admin-success" role="status">
          Commande {deleted} supprimée définitivement.
        </p>
      )}
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">
            {admin ? "VOTRE BOUTIQUE" : "VOS COMMANDES"}
          </span>
          <h1>{admin ? "Commandes." : "Vos commandes."}</h1>
          <p>
            {admin
              ? "Commandes, adresses de livraison, annulations et paiements reçus."
              : "Suivez vos commandes jusqu’à la livraison."}
          </p>
        </div>
      </div>
      {error && (
        <div className="empty-state" role="alert">
          <h2>Impossible d’afficher les commandes.</h2>
          <p>{error}</p>
          <button
            className="button button-brown"
            onClick={() => setReload((value) => value + 1)}
          >
            <RefreshCw size={15} />
            Réessayer
          </button>
        </div>
      )}
      {!data && !error && (
        <div className="catalog-loading" role="status">
          <span className="spinner" />
          Chargement des commandes…
        </div>
      )}
      {data && !data.orders.length && (
        <div className="empty-state">
          <Package size={34} />
          <h2>Aucune commande pour le moment.</h2>
          <p>
            {admin
              ? "Les nouvelles commandes des clients apparaîtront ici."
              : "Parcourez la boutique pour passer votre première commande."}
          </p>
          <Link className="button button-brown" to="/">
            Retour à l’accueil
            <ArrowRight size={17} />
          </Link>
        </div>
      )}
      {data && data.orders.length > 0 && (
        <>
          <p className="result-count">{data.total} commande(s)</p>
          <div className="admin-table-scroll">
            <table className="admin-product-table order-table">
              <thead>
                <tr>
                  <th>Commande</th>
                  <th>{admin ? "Client" : "Passée le"}</th>
                  <th>Statut</th>
                  <th>Total</th>
                  <th>Paiement</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong className="order-number">
                        {order.orderNumber}
                      </strong>
                      <small>{order.itemCount} article(s)</small>
                    </td>
                    <td>
                      {admin ? (
                        <>
                          {order.customerName}
                          <small>{order.city}</small>
                        </>
                      ) : (
                        formatOrderDate(order.createdAt)
                      )}
                    </td>
                    <td>
                      <span
                        className={`order-status order-status-${order.status}`}
                      >
                        {statusLabel[order.status]}
                      </span>
                    </td>
                    <td>{formatMad(order.totalCentimes)}</td>
                    <td>
                      {order.paymentStatus === "paid"
                        ? "Payée en espèces"
                        : "Non payée · à la livraison"}
                    </td>
                    <td>
                      <Link
                        className="text-link"
                        to={`${admin ? "/admin" : ""}/orders/${order.id}`}
                      >
                        Voir la commande
                        <ArrowRight size={15} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.total > data.limit && (
            <div className="pagination">
              <button
                className="button button-outline"
                disabled={page <= 1}
                onClick={() => setParams({ page: String(page - 1) })}
              >
                Précédent
              </button>
              <span>Page {page}</span>
              <button
                className="button button-outline"
                disabled={page >= Math.ceil(data.total / data.limit)}
                onClick={() => setParams({ page: String(page + 1) })}
              >
                Suivant
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
export function CustomerOrder() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setOrder(null);
    api<{ order: OrderDetails }>(`/orders/${id}`, { signal: controller.signal })
      .then((result) => setOrder(result.order))
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, [id, reload]);
  return (
    <section className="wrap order-detail-page">
      <Link to="/" className="text-link">
        ← Retour à l’accueil
      </Link>
      {error ? (
        <div className="page-status" role="alert">
          <h1>Impossible d’afficher cette commande.</h1>
          <p>{error}</p>
          <button
            className="button button-brown"
            onClick={() => setReload((value) => value + 1)}
          >
            Réessayer
          </button>
        </div>
      ) : !order ? (
        <div className="page-status" role="status">
          <span className="spinner" />
          Chargement de votre commande…
        </div>
      ) : (
        <OrderView order={order} confirmed={params.get("confirmed") === "1"} />
      )}
    </section>
  );
}
