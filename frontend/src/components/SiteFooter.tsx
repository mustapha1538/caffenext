import { Link } from "react-router-dom";
import { ChevronRight, MapPin } from "lucide-react";
import { Brand } from "./Brand";
import { categories } from "../data/categories";
import { INSTAGRAM_URL, TIKTOK_URL } from "../data/contact";
import { useStoreContact } from "./StoreSections";
import "../footer.css";

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}
function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M16.6 3c.3 2.3 1.7 3.9 4 4.1v3.1c-1.5.1-2.9-.4-4-1.2v6.1c0 3.5-2.6 5.9-5.8 5.9A5.6 5.6 0 0 1 5.2 15.4c0-3.4 2.9-6 6.6-5.5v3.2c-1.7-.4-3.4.6-3.4 2.3 0 1.4 1.1 2.4 2.4 2.4 1.5 0 2.5-1 2.5-2.9V3h3.3Z" />
    </svg>
  );
}

// A social icon: a real link once its address is filled in data/contact.ts, a soft "Bientôt" badge until then.
function Social({ name, url, icon }: { name: string; url: string; icon: React.ReactNode }) {
  return url ? (
    <a className="sf-social" href={url} target="_blank" rel="noopener noreferrer" aria-label={`MACHINEXT sur ${name}`}>
      {icon}
    </a>
  ) : (
    <span className="sf-social is-soon" title={`${name} : bientôt disponible`} aria-label={`${name} : bientôt disponible`}>
      {icon}
    </span>
  );
}

export function SiteFooter() {
  const { whatsappNumber, whatsappMessage } = useStoreContact();
  const whatsapp = whatsappNumber.replace(/\D/g, "");
  return (
    <footer className="site-footer">
      <div className="wrap sf-main">
        <div className="sf-about">
          <Brand light />
          <p>
            De bons outils et de bons cafés, livrés chez vous partout au Maroc.
          </p>
          <div className="sf-follow">
            <span>Suivez-nous</span>
            <div className="sf-socials">
              <Social name="Instagram" url={INSTAGRAM_URL} icon={<InstagramIcon />} />
              <Social name="TikTok" url={TIKTOK_URL} icon={<TikTokIcon />} />
            </div>
          </div>
        </div>

        <nav className="sf-col" aria-label="Nos rayons">
          <h3>Nos rayons</h3>
          {categories.map((category) => (
            <Link key={category.key} to={`/shop?group=${category.key}`}>
              <ChevronRight size={14} aria-hidden="true" />
              {category.short}
            </Link>
          ))}
        </nav>

        <nav className="sf-col" aria-label="La boutique">
          <h3>La boutique</h3>
          <Link to="/cart">
            <ChevronRight size={14} aria-hidden="true" />
            Votre panier
          </Link>
          <Link to="/about">
            <ChevronRight size={14} aria-hidden="true" />
            À propos de nous
          </Link>
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(whatsappMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ChevronRight size={14} aria-hidden="true" />
              Nous contacter
            </a>
          )}
        </nav>
      </div>

      <div className="sf-bottom">
        <div className="wrap">
          <span>© {new Date().getFullYear()} MACHINEXT · Tous droits réservés</span>
          <span className="sf-place">
            <MapPin size={14} aria-hidden="true" /> Maroc · Prix en DH
          </span>
        </div>
      </div>
    </footer>
  );
}
