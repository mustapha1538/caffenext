import { createContext, useContext } from "react";
import type { CartLine, CartQuote, QuotedCartLine } from "../types/cart";
// What was just put in the cart, for the "Article ajouté au panier" panel.
export interface JustAdded {
  item: QuotedCartLine;
  added: number;
  subtotalCentimes: number;
  count: number;
}
export interface CartContextValue {
  lines: CartLine[];
  quote: CartQuote | null;
  loading: boolean;
  busy: boolean;
  error: string;
  actionError: string;
  storageWarning: string;
  add: (
    productId: string,
    variantId: string | null,
    quantity: number,
    options?: { silent?: boolean },
  ) => Promise<void>;
  justAdded: JustAdded | null;
  closeJustAdded: () => void;
  update: (
    productId: string,
    variantId: string | null,
    quantity: number,
  ) => Promise<void>;
  remove: (productId: string, variantId: string | null) => void;
  refresh: () => void;
  consumeOrder: (orderId: string, items: CartLine[]) => void;
}
export const CartContext = createContext<CartContextValue | null>(null);
export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("CartProvider required");
  return value;
}
