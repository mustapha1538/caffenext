import { Coffee, HeartHandshake, MapPin } from "lucide-react";
import {
  CategoryTiles,
  HowToOrder,
} from "../components/StoreSections";
const values = [
  {
    icon: Coffee,
    title: "Pensé pour le quotidien",
    text: "Nous choisissons des produits utiles au quotidien : outils barista, tasses, accessoires de préparation et tout ce qui rend votre café meilleur.",
  },
  {
    icon: MapPin,
    title: "Une boutique marocaine",
    text: "Des prix en dirhams, la livraison dans tout le pays et le paiement à la réception. Commander est aussi simple que chez votre commerçant habituel.",
  },
  {
    icon: HeartHandshake,
    title: "Simple et transparent",
    text: "Pas de compte à créer, pas de paiement en ligne. Vous voyez le total, livraison comprise, avant de commander.",
  },
];
export function About() {
  return (
    <div className="about-page-shell">
      <section className="wrap about-hero">
        <div className="about-page">
          <span className="eyebrow">DÉCOUVREZ MACHINEXT</span>
          <h1>
            L’amour
            <br />
            du bon <em>café.</em>
          </h1>
          <p className="about-lead">
            Le café est un petit moment de la journée qui mérite qu’on en prenne
            soin.
          </p>
          <p>
            MACHINEXT est une boutique marocaine d’accessoires et d’équipements
            pour le café. Nous proposons l’essentiel pour le quotidien : outils
            barista, tasses, accessoires de préparation et tout ce qui vous aide
            à préparer le café comme vous l’aimez.
          </p>
          <p>
            Vous trouverez aussi des capsules et dosettes, du café en grains et
            moulu, des machines, des moulins, des produits d’entretien et des
            pièces détachées.
          </p>
        </div>
        <figure className="about-visual">
          <img
            src="/images/coffee-ritual.png"
            alt="Outils pour espresso, pot à lait et tasse en céramique sur un comptoir en bois"
            loading="lazy"
          />
          <figcaption>Le plaisir d’un bon café.</figcaption>
        </figure>
      </section>
      <section className="wrap section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">CE QUI COMPTE POUR NOUS</span>
            <h2>Trois engagements simples.</h2>
          </div>
        </div>
        <div className="about-values">
          {values.map((value) => (
            <article key={value.title}>
              <span className="service-promise-icon">
                <value.icon size={24} strokeWidth={1.4} />
              </span>
              <h3>{value.title}</h3>
              <p>{value.text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="wrap section about-ranges">
        <div className="section-heading">
          <div>
            <span className="eyebrow">NOS RAYONS</span>
            <h2>Tout pour votre café.</h2>
          </div>
        </div>
        <CategoryTiles />
      </section>
      <section className="wrap section">
        <HowToOrder />
      </section>
    </div>
  );
}
