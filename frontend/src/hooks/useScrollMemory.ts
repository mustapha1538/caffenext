import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Remembers where each page was scrolled to. Going back (or forward) returns
// to that spot; opening a new page starts at the top.
const positions = new Map<string, number>();
const STORAGE_KEY = "caffenext.scroll.v1";

try {
  const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}");
  for (const [key, value] of Object.entries(saved))
    if (typeof value === "number") positions.set(key, value);
} catch {
  /* private mode or blocked storage: memory only */
}

function persist() {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(Object.fromEntries([...positions].slice(-50))),
    );
  } catch {
    /* ignore */
  }
}

export function useScrollMemory() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const current = useRef(location.key);

  // One listener for the whole visit: every scroll is saved under the page
  // that is showing at that moment.
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const onScroll = () => positions.set(current.current, window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    // Also save the spot the moment a link is tapped, before the next page shows.
    document.addEventListener("click", onScroll, { capture: true });
    window.addEventListener("pagehide", persist);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onScroll, { capture: true });
      window.removeEventListener("pagehide", persist);
    };
  }, []);

  useLayoutEffect(() => {
    current.current = location.key;
    persist();
    const target =
      navigationType === "POP" ? positions.get(location.key) : undefined;
    if (target === undefined) {
      window.scrollTo({ top: 0 });
      return;
    }
    // The sections of the page load one after another, which makes it grow.
    // Hold the saved position until the page stops growing (or the customer
    // scrolls by themselves), with the browser's own scroll anchoring paused so
    // it doesn't push the view down towards the footer.
    const root = document.documentElement;
    root.style.overflowAnchor = "none";
    let stopped = false;
    let timer = 0;
    let lastHeight = -1;
    let steadyTicks = 0;
    const stop = () => {
      stopped = true;
      window.clearTimeout(timer);
      root.style.overflowAnchor = "";
    };
    const started = Date.now();
    const attempt = () => {
      if (stopped) return;
      const height = root.scrollHeight;
      steadyTicks = height === lastHeight ? steadyTicks + 1 : 0;
      lastHeight = height;
      window.scrollTo({ top: target });
      const reachable = height - window.innerHeight >= target;
      const settled = reachable && steadyTicks >= 8;
      if (settled || Date.now() - started > 5000) stop();
      else timer = window.setTimeout(attempt, 60);
    };
    attempt();
    window.addEventListener("wheel", stop, { passive: true, once: true });
    window.addEventListener("touchstart", stop, { passive: true, once: true });
    return () => {
      stop();
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
    };
  }, [location.key]);
}
