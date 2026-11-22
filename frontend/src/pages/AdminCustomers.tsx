import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Search, Users } from "lucide-react";
import { api } from "../services/api";
import { formatMad } from "../utils/money";
import { statusLabel } from "../components/OrderView";
import type { OrderStatus } from "../types/orders";

interface CustomerList {
  customers: {
    phone: string;
    name: string;
    city: string;
    email: string;
    orders: number;
    spentCentimes: number;
    lastOrderAt: string;
    lastOrderId: string;
    lastStatus: OrderStatus;
  }[];
  total: number;
  page: number;
  limit: number;
}
const dateFormat = new Intl.DateTimeFormat("fr-MA", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Casablanca",
});
// Shows Moroccan numbers the way people dial them: +212612345678 -> 06 12 34 56 78.
function localPhone(phone: string) {
  const match = /^\+212(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(phone);
  return match ? `0${match.slice(1).join(" ")}` : phone;
}

// Clients are grouped by phone number, since customers order without an account.
export function AdminCustomers() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(
    1,
    Math.min(1000, Math.floor(Number(params.get("page")) || 1)),
  );
  const q = (params.get("q") ?? "").slice(0, 100);
  const [input, setInput] = useState(q);
  const [data, setData] = useState<CustomerList | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setData(null);
    const query = new URLSearchParams({ page: String(page) });
    if (q) query.set("q", q);
    api<CustomerList>(`/admin/customers?${query}`, {
      signal: controller.signal,
    })
      .then(setData)
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, [page, q]);
  function search(event: FormEvent) {
    event.preventDefault();
    setParams(input.trim() ? { q: input.trim() } : {});
  }
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  return (
    <div className="admin-page">
      <header className="admin-page-top">
        <div>
          <h1>Clients</h1>
          <p>
            {data
              ? `${data.total} client(s) · regroupés par numéro de téléphone`
              : "Les personnes qui ont commandé dans votre boutique."}
          </p>
        </div>
        <form className="admin-search" onSubmit={search} role="search">
          <Search size={18} />
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Nom, ville ou téléphone"
            aria-label="Rechercher un client"
            maxLength={100}
          />
          <button type="submit" className="admin-button admin-button-small">
            Rechercher
          </button>
        </form>
      </header>
      {error && (
        <p className="admin-alert" role="alert">
          {error}
        </p>
      )}
      {!data && !error && (
        <div className="admin-loading" role="status">
          <span className="spinner" /> Chargement des clients…
        </div>
      )}
      {data && !data.customers.length && (
        <section className="admin-card admin-empty-card">
          <Users size={34} />
          <h2>{q ? "Aucun client trouvé" : "Pas encore de clients"}</h2>
          <p>
            {q
              ? "Essayez un autre nom, une autre ville ou un autre numéro."
              : "Vos clients apparaîtront ici dès leur première commande."}
          </p>
          {q && (
            <button
              type="button"
              className="admin-button admin-button-ghost"
              onClick={() => {
                setInput("");
                setParams({});
              }}
            >
              Voir tous les clients
            </button>
          )}
        </section>
      )}
      {data && data.customers.length > 0 && (
        <section className="admin-card admin-card-flush">
          <div className="admin-table-wrap">
            <table className="admin-table customers-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Ville</th>
                  <th>Commandes</th>
                  <th>Dépensé</th>
                  <th>Dernière commande</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.customers.map((customer) => (
                  <tr key={customer.phone}>
                    <td>
                      <strong className="customer-name">{customer.name}</strong>
                      <a
                        href={`tel:${customer.phone}`}
                        className="customer-phone"
                      >
                        {localPhone(customer.phone)}
                      </a>
                      {customer.email && (
                        <small className="customer-email">
                          {customer.email}
                        </small>
                      )}
                    </td>
                    <td>{customer.city}</td>
                    <td>{customer.orders}</td>
                    <td>
                      <strong>{formatMad(customer.spentCentimes)}</strong>
                    </td>
                    <td>
                      {dateFormat.format(new Date(customer.lastOrderAt))}
                      <small
                        className={`customer-status status-${customer.lastStatus}`}
                      >
                        {statusLabel[customer.lastStatus]}
                      </small>
                    </td>
                    <td>
                      <Link
                        to={`/admin/orders/${customer.lastOrderId}`}
                        className="admin-link"
                      >
                        Voir <ArrowRight size={15} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {data && pages > 1 && (
        <div className="admin-pagination">
          <button
            className="admin-button admin-button-ghost"
            disabled={page <= 1}
            onClick={() =>
              setParams({ ...(q ? { q } : {}), page: String(page - 1) })
            }
          >
            Précédent
          </button>
          <span>
            Page {page} sur {pages}
          </span>
          <button
            className="admin-button admin-button-ghost"
            disabled={page >= pages}
            onClick={() =>
              setParams({ ...(q ? { q } : {}), page: String(page + 1) })
            }
          >
            Suivant
          </button>
        </div>
      )}
    </div>
  );
}
