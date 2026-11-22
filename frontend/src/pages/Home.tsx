import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Bean,
  Coffee,
  SlidersHorizontal,
} from "lucide-react";
import { HeroCarousel } from "../components/HeroCarousel";
import { RayonProducts } from "../components/RayonProducts";
import { NewArrivals } from "../components/NewArrivals";
import { ProductSpotlight } from "../components/ProductSpotlight";
import {
  HowToOrder,
  StoreFaq,
} from "../components/StoreSections";
export function Home() {
  return (
    <>
      <HeroCarousel />
      <ProductSpotlight />
      <RayonProducts />
      <NewArrivals />
      <section className="accessory-story wrap">
        <div className="story-side">
          <span className="eyebrow">VOTRE CAFÉ, À VOTRE FAÇON</span>
          <h2>
            Un meilleur café <br />
            commence par les <em>détails.</em>
          </h2>
          <p>
            Le bon tasseur, votre tasse préférée, un pot à lait agréable en main
            : les accessoires qui font la différence chaque jour.
          </p>
          <Link className="button button-brown" to="/shop?group=accessories">
            Voir le rayon <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="story-list">
          {[
            {
              title: "Préparer avec précision",
              text: "Tasseurs, balances, doseurs et porte-filtres",
              icon: SlidersHorizontal,
            },
            {
              title: "Servir avec plaisir",
              text: "Pots à lait, mousseurs, tasses et verres",
              icon: Coffee,
            },
            {
              title: "Entretenir son matériel",
              text: "Filtres, brosses, rangement et entretien",
              icon: Bean,
            },
          ].map((item, index) => (
            <Link
              to="/shop?group=accessories"
              key={item.title}
            >
              <span className="story-icon">
                <item.icon size={26} strokeWidth={1.3} />
              </span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
              <ArrowUpRight size={20} />
            </Link>
          ))}
        </div>
      </section>
      <section className="section wrap home-help">
        <HowToOrder />
        <StoreFaq />
      </section>
    </>
  );
}
