import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Banknote,
  ChevronDown,
  ClipboardList,
  PhoneCall,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { api } from "../services/api";
import { categories } from "../data/categories";
import { formatMad, formatMadShort } from "../utils/money";
import {
  WHATSAPP_MESSAGE as DEFAULT_WHATSAPP_MESSAGE,
  WHATSAPP_NUMBER as DEFAULT_WHATSAPP_NUMBER,
} from "../data/contact";

// Shared storefront content. Only real store facts: cash on delivery, Morocco,
// guest checkout, live stock checks, and the delivery fee from store settings.
interface StoreConfig {
  shippingFeeCentimes: number | null;
  freeShippingFromCentimes: number | null;
  // Contact details, editable from the admin Settings page (fall back to data/contact.ts).
  whatsappNumber?: string;
  whatsappMessage?: string;
}
const DEFAULT_CONFIG: StoreConfig = {
  shippingFeeCentimes: null,
  freeShippingFromCentimes: null,
  whatsappNumber: DEFAULT_WHATSAPP_NUMBER,
  whatsappMessage: DEFAULT_WHATSAPP_MESSAGE,
};
let configRequest: Promise<StoreConfig> | null = null;
// Store settings (delivery fee, free-delivery threshold, contact), read once.
export function useDeliveryConfig() {
  const [config, setConfig] = useState<StoreConfig>(DEFAULT_CONFIG);
  useEffect(() => {
    let active = true;
    configRequest ??= api<StoreConfig>("/checkout/config").catch(() => {
      configRequest = null;
      return DEFAULT_CONFIG;
    });
    void configRequest.then((value) => {
      if (active) setConfig(value);
    });
    return () => {
      active = false;
    };
  }, []);
  return config;
}
// WhatsApp contact number and pre-filled message, from the store settings.
export function useStoreContact() {
  const config = useDeliveryConfig();
  return {
    whatsappNumber: config.whatsappNumber ?? DEFAULT_WHATSAPP_NUMBER,
    whatsappMessage: config.whatsappMessage ?? DEFAULT_WHATSAPP_MESSAGE,
  };
}
export function useDeliveryFee() {
  return useDeliveryConfig().shippingFeeCentimes;
}
export function freeDeliveryText(freeFrom: number | null) {
  return freeFrom
    ? `Livraison gratuite à partir de ${formatMadShort(freeFrom)}`
    : "";
}

const steps = [
  {
    icon: ShoppingBag,
    title: "Choisissez vos produits",
    text: "Ajoutez-les à votre panier. Il reste enregistré sur cet appareil.",
  },
  {
    icon: ClipboardList,
    title: "Indiquez votre adresse",
    text: "Votre nom, votre téléphone et votre adresse. Ni compte, ni mot de passe.",
  },
  {
    icon: PhoneCall,
    title: "Nous vous appelons",
    text: "Nous vous contactons au numéro indiqué pour confirmer la commande.",
  },
  {
    icon: Banknote,
    title: "Vous payez à la livraison",
    text: "Vous réglez le total en espèces au livreur.",
  },
];
export function HowToOrder() {
  return (
    <section className="how-to-order">
      <div className="section-heading">
        <div>
          <span className="eyebrow">COMMANDER, C’EST SIMPLE</span>
          <h2>Votre commande en quatre étapes.</h2>
        </div>
      </div>
      <ol className="order-steps">
        {steps.map((step, index) => (
          <li key={step.title}>
            <span className="order-step-number">0{index + 1}</span>
            <span className="order-step-icon">
              <step.icon size={24} strokeWidth={1.4} />
            </span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function StoreFaq() {
  const { shippingFeeCentimes: fee, freeShippingFromCentimes: freeFrom } =
    useDeliveryConfig();
  const questions = [
    {
      q: "Dois-je créer un compte ?",
      a: "Non. Vous commandez directement, sans compte. Nous vous demandons seulement votre nom, votre numéro de téléphone et votre adresse. L’e-mail est facultatif.",
    },
    {
      q: "Comment se passe le paiement ?",
      a: "Vous payez à la livraison, en espèces. Aucun paiement n’est demandé sur internet.",
    },
    {
      q: "Où livrez-vous, et à quel prix ?",
      a:
        fee !== null
          ? `Nous livrons partout au Maroc pour ${formatMad(fee)}${freeFrom ? `, et gratuitement dès ${formatMadShort(freeFrom)} d’achat` : ""}. Vous voyez le total avant de valider la commande.`
          : "Nous livrons partout au Maroc. Les frais de livraison et le total sont affichés avant de valider la commande.",
    },
    {
      q: "Comment savoir si ma commande est confirmée ?",
      a: "Juste après la commande, une page de confirmation affiche votre numéro de commande. Nous vous appelons ensuite pour la confirmer.",
    },
    {
      q: "Et si un article n’est plus disponible ?",
      a: "Le stock est vérifié en temps réel. Si un article est épuisé avant votre commande, nous vous le signalons pour que vous puissiez modifier votre panier.",
    },
  ];
  return (
    <section className="store-faq">
      <span className="eyebrow">BON À SAVOIR</span>
      <h2>Vos questions, nos réponses.</h2>
      <div className="faq-list">
        {questions.map((item, index) => (
          <details key={item.q} open={index === 0}>
            <summary>
              {item.q}
              <ChevronDown size={18} />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

// Compact category tiles: one warm intro tile, then one tile per category
// with a centred icon and a short name. 2 columns on phones, one row on computers.
export function CategoryTiles({ intro = true }: { intro?: boolean }) {
  return (
    <div className={`rayon-grid ${intro ? "has-intro" : ""}`}>
      {intro && (
        <div className="rayon-intro">
          <strong>Plongez dans notre monde du café&nbsp;!</strong>
        </div>
      )}
      {categories.map((category) => (
        <Link
          className={`rayon-tile tone-${category.tone}`}
          to={`/shop?group=${category.key}`}
          key={category.key}
          aria-label={category.name}
        >
          <span className="rayon-icon" aria-hidden="true">
            <category.icon size={40} strokeWidth={1.4} />
          </span>
          <span className="rayon-name">{category.tile}</span>
        </Link>
      ))}
    </div>
  );
}

// Fills empty product-grid slots while the catalogue is still small (same card shape).
export function ComingSoonCard({ categoryKey }: { categoryKey: string }) {
  const category =
    categories.find((item) => item.key === categoryKey) ?? categories[0]!;
  const link = `/shop?group=${category.key}`;
  return (
    <article className={`pcard pcard-soon tone-${category.tone}`}>
      <Link
        className="pcard-image"
        to={link}
        aria-label={`Découvrir ${category.short}`}
      >
        <span className="pcard-soon-icon">
          <category.icon size={56} strokeWidth={1.2} />
        </span>
        <span className="pcard-badge pcard-badge-soon">Bientôt plus</span>
      </Link>
      <h3 className="pcard-title">
        <Link to={link}>{category.short}</Link>
      </h3>
      <p className="pcard-soon-text">De nouveaux produits arrivent.</p>
      <div className="pcard-actions">
        <Link className="pcard-button pcard-add" to={link}>
          Voir le rayon
        </Link>
      </div>
    </article>
  );
}

// Shows how much is left before delivery becomes free.
export function FreeDeliveryProgress({ subtotal }: { subtotal: number }) {
  const { shippingFeeCentimes: fee, freeShippingFromCentimes: freeFrom } =
    useDeliveryConfig();
  if (!freeFrom) return null;
  const reached = subtotal >= freeFrom;
  const percent = Math.min(100, Math.round((subtotal / freeFrom) * 100));
  return (
    <div className={`free-delivery ${reached ? "is-reached" : ""}`}>
      <p>
        <Truck size={18} />
        {reached ? (
          <strong>Bonne nouvelle : la livraison est gratuite !</strong>
        ) : (
          <span>
            Plus que <strong>{formatMad(freeFrom - subtotal)}</strong> pour la
            livraison gratuite
            {fee !== null ? ` (sinon ${formatMad(fee)})` : ""}.
          </span>
        )}
      </p>
      <span className="free-delivery-bar" aria-hidden="true">
        <span style={{ width: `${percent}%` }} />
      </span>
    </div>
  );
}
