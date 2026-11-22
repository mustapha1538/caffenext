import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Banknote,
  Bean,
  ChevronLeft,
  ChevronRight,
  Coffee,
  PhoneCall,
  Truck,
  UserCheck,
} from "lucide-react";
import { api } from "../services/api";
import { formatMad, formatMadShort } from "../utils/money";
import { useDeliveryConfig } from "./StoreSections";
import "../carousel.css";

interface Banner {
  url: string;
  alt: string;
  link: string;
}

// Home page carousel: swipe on phones, arrows and dots on computers, advances by itself.
// Uses the administrator's banners when there are any, otherwise four built-in slides.
export function HeroCarousel() {
  const [banners, setBanners] = useState<Banner[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    api<{ banners: Banner[] }>("/store/banners", { signal: controller.signal })
      .then((data) => setBanners(data.banners))
      .catch(() => setBanners([]));
    return () => controller.abort();
  }, []);
  if (banners === null) return <div className="hero-carousel is-loading" />;
  const slides: ReactNode[] = banners.length
    ? banners.map((banner, index) => (
        <BannerSlide banner={banner} first={index === 0} key={banner.url} />
      ))
    : [
        <WelcomeSlide key="welcome" />,
        <FreeDeliverySlide key="delivery" />,
        <PaymentSlide key="payment" />,
      ];
  return <Carousel slides={slides} uploaded={banners.length > 0} />;
}

function Carousel({
  slides,
  uploaded,
}: {
  slides: ReactNode[];
  uploaded: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const goTo = useCallback(
    (index: number) => {
      const element = track.current;
      if (!element) return;
      const target = (index + count) % count;
      element.scrollTo({
        left: target * element.clientWidth,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    },
    [count],
  );
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () =>
      setActive(Math.round(element.scrollLeft / element.clientWidth));
    element.addEventListener("scroll", update, { passive: true });
    return () => element.removeEventListener("scroll", update);
  }, []);
  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => goTo(active + 1), 6000);
    return () => window.clearInterval(timer);
  }, [active, paused, count, goTo]);
  return (
    <section
      className={`hero-carousel ${uploaded ? "is-banners" : ""}`}
      aria-roledescription="carrousel"
      aria-label="À la une"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div className="hero-track" ref={track}>
        {slides.map((slide, index) => (
          <div
            className="hero-slide"
            key={index}
            role="group"
            aria-roledescription="diapositive"
            aria-label={`${index + 1} sur ${count}`}
            aria-hidden={index !== active}
          >
            {slide}
          </div>
        ))}
      </div>
      {count > 1 && (
        <>
          <button
            type="button"
            className="hero-arrow hero-arrow-prev"
            onClick={() => goTo(active - 1)}
            aria-label="Diapositive précédente"
          >
            <ChevronLeft size={24} />
          </button>
          <button
            type="button"
            className="hero-arrow hero-arrow-next"
            onClick={() => goTo(active + 1)}
            aria-label="Diapositive suivante"
          >
            <ChevronRight size={24} />
          </button>
          <div className="hero-dots">
            {slides.map((_, index) => (
              <button
                type="button"
                key={index}
                className={index === active ? "is-active" : ""}
                onClick={() => goTo(index)}
                aria-label={`Aller à la diapositive ${index + 1}`}
                aria-current={index === active}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function BannerSlide({ banner, first }: { banner: Banner; first: boolean }) {
  const image = (
    <img
      src={banner.url}
      alt={banner.alt}
      loading={first ? "eager" : "lazy"}
      fetchPriority={first ? "high" : "auto"}
    />
  );
  return banner.link ? (
    <Link to={banner.link} className="banner-slide">
      {image}
    </Link>
  ) : (
    <div className="banner-slide">{image}</div>
  );
}

function WelcomeSlide() {
  return (
    <div className="hero">
      <div className="hero-copy">
        <span className="eyebrow">
          <span className="tiny-line" /> BOUTIQUE DE CAFÉ AU MAROC
        </span>
        <h1>
          Le bon café,
          <br />
          <em>chez vous.</em>
        </h1>
        <p>
          Accessoires, capsules, café et machines,
          <br className="desktop-break" /> livrés chez vous. Vous payez à la
          réception.
        </p>
        <div className="hero-actions">
          <Link className="button button-yellow" to="/shop?group=accessories">
            Voir les accessoires <ArrowUpRight size={19} />
          </Link>
        </div>
        <div className="hero-footnote">
          <span className="mini-bean">
            <Bean size={23} />
          </span>
          <span>
            Commande simple, sans compte.
            <br />
            <strong>Paiement en espèces à la livraison.</strong>
          </span>
        </div>
      </div>
      <div className="hero-visual">
        <img
          className="hero-photo"
          src="/images/coffee-ritual.png"
          alt="Un coin café chaleureux avec un pot à lait, des outils pour espresso et une tasse en céramique"
          fetchPriority="high"
        />
        <div className="hero-image-shade" />
        <div className="hero-stamp">
          <Coffee size={23} />
          <span>
            LIVRAISON
            <br />
            <strong>PARTOUT AU MAROC</strong>
          </span>
        </div>
        <div className="hero-caption">
          <span>POUR VOS MATINS</span>
          <p>Le plaisir des petits détails.</p>
        </div>
      </div>
    </div>
  );
}

function FreeDeliverySlide() {
  const { shippingFeeCentimes: fee, freeShippingFromCentimes: freeFrom } =
    useDeliveryConfig();
  return (
    <div className="promo-slide promo-yellow">
      <div className="promo-copy">
        <span className="promo-kicker">PARTOUT AU MAROC</span>
        <h2>
          Livraison gratuite
          <br />
          dès {freeFrom ? formatMadShort(freeFrom) : "500 DH"}
        </h2>
        <p>
          {fee !== null
            ? `En dessous, la livraison coûte seulement ${formatMad(fee)}.`
            : "Livraison à domicile, partout au Maroc."}{" "}
          Vous payez à la réception.
        </p>
      </div>
      <div className="promo-art" aria-hidden="true">
        <span className="promo-circle">
          <Truck size={120} strokeWidth={1.2} />
        </span>
        <span className="promo-badge">
          <small>OFFERTE</small>
          {freeFrom ? formatMadShort(freeFrom) : "500 DH"}
        </span>
      </div>
    </div>
  );
}

function PaymentSlide() {
  return (
    <div className="promo-slide promo-brown">
      <div className="promo-copy">
        <span className="promo-kicker">SIMPLE ET SANS RISQUE</span>
        <h2>
          Vous payez
          <br />à la réception.
        </h2>
        <p>Aucun paiement en ligne. Commandez en deux minutes, sans compte.</p>
      </div>
      <ul className="promo-steps">
        <li>
          <UserCheck size={26} />
          <span>Sans compte : nom, téléphone, adresse</span>
        </li>
        <li>
          <PhoneCall size={26} />
          <span>Nous vous appelons pour confirmer</span>
        </li>
        <li>
          <Banknote size={26} />
          <span>Vous payez en espèces au livreur</span>
        </li>
      </ul>
    </div>
  );
}
