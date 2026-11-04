import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Bean,
  Coffee,
  SlidersHorizontal,
} from "lucide-react";
import { categories } from "../data/categories";
import { CatalogPreview } from "../components/CatalogPreview";
export function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="tiny-line" /> SMALL DETAILS. GREAT COFFEE.
          </span>
          <h1>
            Make every
            <br />
            cup <em>yours.</em>
          </h1>
          <p>
            From the first grind to the finishing touch.
            <br className="desktop-break" /> Find the tools and flavours for
            your daily ritual.
          </p>
          <div className="hero-actions">
            <Link className="button button-yellow" to="/shop?group=accessories">
              Explore accessories <ArrowUpRight size={19} />
            </Link>
            <Link className="text-link" to="/shop">
              Shop everything <ArrowRight size={17} />
            </Link>
          </div>
          <div className="hero-footnote">
            <span className="mini-bean">
              <Bean size={23} />
            </span>
            <span>
              For the home barista.
              <br />
              <strong>And the coffee lover in all of us.</strong>
            </span>
          </div>
        </div>
        <div className="hero-visual">
          <img
            className="hero-photo"
            src="/images/coffee-ritual.png"
            alt="A warm coffee bar with a milk pitcher, espresso tools and a ceramic cup"
            fetchPriority="high"
          />
          <div className="hero-image-shade" />
          <div className="hero-stamp">
            <Coffee size={23} />
            <span>
              THE DAILY
              <br />
              <strong>RITUAL CLUB</strong>
            </span>
          </div>
          <div className="hero-caption">
            <span>THE ART OF A BETTER MORNING</span>
            <p>It’s the little things.</p>
          </div>
          <span className="hero-image-index">01 / THE ESSENTIALS</span>
        </div>
      </section>
      <div className="ritual-strip">
        <span>
          <Coffee size={18} /> Tools for your daily ritual
        </span>
        <span>
          <Bean size={18} /> Capsules, beans & beyond
        </span>
        <span>
          <SlidersHorizontal size={18} /> Find your perfect setup
        </span>
      </div>
      <section className="section wrap">
        <div className="section-heading">
          <div>
            <span className="eyebrow">FIND YOUR COFFEE CORNER</span>
            <h2>Something for every ritual.</h2>
          </div>
          <Link className="text-link" to="/shop">
            Explore the shop <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="category-grid">
          {categories.map((category, index) => (
            <Link
              className={`category-card tone-${category.tone}`}
              to={`/shop?group=${category.key}`}
              key={category.key}
            >
              <div className="category-art">
                <span className="category-number">0{index + 1}</span>
                <category.icon size={70} strokeWidth={1} />
                <span className="category-arrow">
                  <ArrowUpRight size={19} />
                </span>
              </div>
              <div className="category-copy">
                <h3>{category.short}</h3>
                <p>{category.detail}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="accessory-story wrap">
        <div className="story-side">
          <span className="eyebrow">YOUR BREW. YOUR WAY.</span>
          <h2>
            A better cup starts
            <br />
            with the <em>details.</em>
          </h2>
          <p>
            The right tamper. Your favourite cup. A pitcher that feels just
            right. Make room for the essentials that make your coffee, yours.
          </p>
          <Link className="button button-brown" to="/shop?group=accessories">
            Meet the accessories <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="story-list">
          {[
            {
              title: "Prepare with precision",
              text: "Tampers, scales, dosing tools & portafilters",
              icon: SlidersHorizontal,
            },
            {
              title: "Pour a little happiness",
              text: "Milk pitchers, frothers, cups & glasses",
              icon: Coffee,
            },
            {
              title: "Keep the ritual going",
              text: "Filters, brushes, storage & everyday care",
              icon: Bean,
            },
          ].map((item, index) => (
            <Link
              to={`/shop?group=${index === 2 ? "care" : "accessories"}`}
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
      <section className="section wrap">
        <div className="section-heading">
          <div>
            <span className="eyebrow">THE NEXT THING YOU’LL LOVE</span>
            <h2>Discover the collection.</h2>
          </div>
          <Link to="/shop" className="text-link">
            View all essentials <ArrowUpRight size={18} />
          </Link>
        </div>
        <CatalogPreview query="limit=4" compact />
      </section>
      <section className="coffee-banner wrap">
        <Bean size={90} strokeWidth={0.8} />
        <div>
          <span className="eyebrow">FIND YOUR EVERYDAY FAVOURITE</span>
          <h2>Good beans. Great beginnings.</h2>
          <p>Explore coffee beans, ground coffee, capsules and pods.</p>
        </div>
        <Link to="/shop?group=coffee" className="button button-outline">
          Find your flavour <ArrowUpRight size={18} />
        </Link>
      </section>
    </>
  );
}
