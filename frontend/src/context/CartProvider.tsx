import { useState, useEffect, useRef, type ReactNode } from "react";
import { CartContext } from "./cart-context";
import { useAuth } from "./auth";
import { api } from "../services/api";
import { cartStorageKey, lineKey, readSavedCart } from "../utils/cart-storage";
import type { CartLine, CartQuote } from "../types/cart";
const emptyQuote: CartQuote = {
  items: [],
  subtotalCentimes: 0,
  currency: "MAD",
  hasIssues: false,
};
export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [lines, setLines] = useState<CartLine[]>(() => {
    try {
      return readSavedCart(localStorage.getItem(cartStorageKey));
    } catch {
      return [];
    }
  });
  const current = useRef(lines);
  const pending = useRef(false);
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const [reload, setReload] = useState(0);
  const [actionError, setActionError] = useState("");
  function commit(next: CartLine[]) {
    current.current = next;
    setLines(next);
  }
  useEffect(() => {
    try {
      localStorage.setItem(
        cartStorageKey,
        JSON.stringify({ version: 1, items: lines }),
      );
      setStorageWarning("");
    } catch {
      setStorageWarning(
        "This browser could not save your cart. Keep this page open to retain it for this visit.",
      );
    }
  }, [lines]);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === cartStorageKey || event.key === null)
        commit(readSavedCart(event.newValue));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    const recheck = () => {
      if (current.current.length) setReload((value) => value + 1);
    };
    window.addEventListener("focus", recheck);
    return () => window.removeEventListener("focus", recheck);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setQuote(null);
    if (!lines.length) {
      setQuote(emptyQuote);
      setLoading(false);
      return () => controller.abort();
    }
    setLoading(true);
    api<CartQuote>("/cart/quote", {
      method: "POST",
      body: { items: lines },
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) setQuote(result);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [lines, reload, user?.id]);
  async function change(
    productId: string,
    variantId: string | null,
    quantity: number,
    append: boolean,
  ) {
    if (pending.current)
      throw new Error("Your cart is updating. Please try again in a moment.");
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99)
      throw new Error("Choose a whole quantity between 1 and 99.");
    const snapshot = current.current;
    const target = { productId, variantId };
    const key = lineKey(target);
    const existing = snapshot.find((line) => lineKey(line) === key);
    const nextQuantity = quantity + (append ? (existing?.quantity ?? 0) : 0);
    if (nextQuantity > 99)
      throw new Error("Use at most 99 units of the same item.");
    const next = existing
      ? snapshot.map((line) =>
          lineKey(line) === key ? { ...line, quantity: nextQuantity } : line,
        )
      : [...snapshot, { ...target, quantity: nextQuantity }];
    if (next.length > 50)
      throw new Error("Your cart can hold up to 50 different items.");
    pending.current = true;
    setBusy(true);
    setActionError("");
    try {
      const verified = await api<CartQuote>("/cart/quote", {
        method: "POST",
        body: { items: next },
      });
      const item = verified.items.find((line) => lineKey(line) === key);
      if (!item || item.issue)
        throw new Error(item?.issue ?? "This item is unavailable.");
      if (current.current !== snapshot)
        throw new Error("Your cart changed in another tab. Please try again.");
      commit(next);
    } catch (error) {
      setActionError((error as Error).message);
      throw error;
    } finally {
      pending.current = false;
      setBusy(false);
      setReload((value) => value + 1);
    }
  }
  function remove(productId: string, variantId: string | null) {
    setActionError("");
    commit(
      current.current.filter(
        (line) => lineKey(line) !== lineKey({ productId, variantId }),
      ),
    );
  }
  return (
    <CartContext.Provider
      value={{
        lines,
        quote,
        loading,
        busy,
        error,
        actionError,
        storageWarning,
        add: (id, variant, quantity) => change(id, variant, quantity, true),
        update: (id, variant, quantity) => change(id, variant, quantity, false),
        remove,
        refresh: () => setReload((value) => value + 1),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
