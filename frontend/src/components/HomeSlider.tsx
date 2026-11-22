import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "../home-slider.css";

// One row of product cards that scrolls left and right (swipe on phone,
// arrows or trackpad on computer). Used by "Nouveautés" and "Nos produits".
export function HomeSlider({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = () => {
      setCanPrev(el.scrollLeft > 4);
      setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [children]);

  function move(direction: 1 | -1) {
    const el = row.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const step = card ? card.getBoundingClientRect().width + 16 : el.clientWidth * 0.8;
    // Move by the number of whole cards that fit, so the next set lines up.
    const perView = Math.max(1, Math.floor(el.clientWidth / step));
    el.scrollBy({ left: direction * step * perView, behavior: "smooth" });
  }

  return (
    <div className="home-slider-wrap">
      <button
        type="button"
        className="home-slider-arrow prev"
        aria-label={`${label} : produits précédents`}
        onClick={() => move(-1)}
        hidden={!canPrev}
      >
        <ChevronLeft size={22} />
      </button>
      <div className="product-grid home-slider" ref={row} role="group" aria-label={label}>
        {children}
      </div>
      <button
        type="button"
        className="home-slider-arrow next"
        aria-label={`${label} : produits suivants`}
        onClick={() => move(1)}
        hidden={!canNext}
      >
        <ChevronRight size={22} />
      </button>
    </div>
  );
}
