import { Link } from "react-router-dom";
import { PackageCheck, Banknote } from "lucide-react";
import type { OrderDetails, OrderStatus } from "../types/orders";
import { formatMad } from "../utils/money";
import { formatOrderDate } from "../utils/checkout";
export const statusLabel: Record<OrderStatus, string> = {
  pending: "En attente de confirmation",
  confirmed: "Confirmée",
  processing: "En préparation",
  shipped: "Expédiée",
  postponed: "Livraison reportée",
  delivered: "Livrée",
  cancelled: "Annulée",
};
export function OrderView({
  order,
  confirmed = false,
}: {
  order: OrderDetails;
  confirmed?: boolean;
}) {
  return (
    <>
      <div className="order-detail-heading">
        <span className="order-heading-icon">
          <PackageCheck size={31} />
        </span>
        <span className="eyebrow">
          {confirmed ? "MERCI D’AVOIR CHOISI MACHINEXT" : "VOTRE COMMANDE"}
        </span>
        <h1>
          {order.status === "cancelled"
            ? "Commande annulée."
            : confirmed
              ? "Votre commande est bien enregistrée."
              : "Le détail de votre commande."}
        </h1>
        <p className="order-number">{order.orderNumber}</p>
        <p>Passée le {formatOrderDate(order.createdAt)}</p>
        <span className={`order-status order-status-${order.status}`}>
          {statusLabel[order.status]}
        </span>
      </div>
      <div className="order-detail-grid">
        <div>
          <section className="checkout-panel">
            <h2>Vos articles</h2>
            {order.items.map((item, index) => (
              <div
                className="order-product-line"
                key={`${item.productId}:${item.variantId}:${index}`}
              >
                {item.image && (
                  <img src={item.image.url} alt={item.image.alt || item.name} />
                )}
                <div>
                  <strong>{item.name}</strong>
                  {item.variantName && <small>{item.variantName}</small>}
                  <small>
                    Qté {item.quantity} · {formatMad(item.unitPriceCentimes)}{" "}
                    l’unité
                  </small>
                </div>
                <span>{formatMad(item.lineTotalCentimes)}</span>
              </div>
            ))}
            <dl className="order-totals">
              <div>
                <dt>Sous-total des articles</dt>
                <dd>{formatMad(order.subtotalCentimes)}</dd>
              </div>
              <div>
                <dt>Livraison</dt>
                <dd>
                  {order.shippingFeeCentimes === 0
                    ? "Gratuite"
                    : formatMad(order.shippingFeeCentimes)}
                </dd>
              </div>
              <div className="order-grand-total">
                <dt>
                  {order.status === "cancelled"
                    ? "Total de la commande annulée"
                    : order.paymentStatus === "paid"
                      ? "Total de la commande"
                      : "Total à payer à la livraison"}
                </dt>
                <dd>{formatMad(order.totalCentimes)}</dd>
              </div>
            </dl>
          </section>
          <section className="checkout-panel">
            <h2>Suivi de la commande</h2>
            <ol className="order-history">
              {order.history.map((event, index) => (
                <li key={index}>
                  <span />
                  <div>
                    <strong>
                      {event.paymentStatus === "paid"
                        ? "Paiement en espèces reçu"
                        : statusLabel[event.status]}
                    </strong>
                    <small>{formatOrderDate(event.at)}</small>
                    {event.note && <p>{event.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <aside>
          <section className="checkout-panel">
            <h2>Adresse de livraison</h2>
            <address className="order-address">
              <strong>{order.shippingAddress.name}</strong>
              <span>{order.shippingAddress.addressLine1}</span>
              {order.shippingAddress.addressLine2 && (
                <span>{order.shippingAddress.addressLine2}</span>
              )}
              <span>
                {order.shippingAddress.city}
                {order.shippingAddress.postalCode
                  ? `, ${order.shippingAddress.postalCode}`
                  : ""}
              </span>
              <span>Maroc</span>
              <a href={`tel:${order.shippingAddress.phone}`}>
                {order.shippingAddress.phone}
              </a>
              <span>{order.contactEmail}</span>
            </address>
            {order.notes && (
              <div className="delivery-notes">
                <h3>Instructions pour le livreur</h3>
                <p>{order.notes}</p>
              </div>
            )}
          </section>
          <section className="checkout-panel payment-panel">
            <h2>
              <Banknote size={22} />
              Paiement à la livraison
            </h2>
            <p>
              {order.status === "cancelled"
                ? "Cette commande a été annulée."
                : order.paymentStatus === "paid"
                  ? "Le paiement en espèces a bien été reçu par la boutique."
                  : `Aucun paiement n’a encore été effectué. ${formatMad(order.totalCentimes)} sont à régler en espèces à la réception de votre commande.`}
            </p>
          </section>
          <Link className="button button-outline" to="/">
            Retour à l’accueil
          </Link>
        </aside>
      </div>
    </>
  );
}
