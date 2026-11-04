import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
export function About() {
  return (
    <section className="wrap about-page">
      <span className="eyebrow">MEET CAFFENEXT</span>
      <h1>
        For the love
        <br />
        of the <em>ritual.</em>
      </h1>
      <p className="about-lead">
        Coffee is a small part of the day that deserves a little more attention.
      </p>
      <p>
        CAFFENEXT is a coffee accessories and equipment shop in Morocco. Our
        focus is the everyday essentials: barista tools, cups, brewing
        accessories and the details that help you make coffee your way.
      </p>
      <p>
        You’ll also find space in our collection for capsules and pods, coffee
        beans and ground coffee, machines, grinders, cleaning products and spare
        parts.
      </p>
      <Link to="/shop" className="button button-brown">
        Find your next essential
        <ArrowUpRight size={18} />
      </Link>
    </section>
  );
}
