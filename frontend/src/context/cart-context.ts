import { createContext, useContext } from "react";
import type { CartLine, CartQuote } from "../types/cart";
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
  ) => Promise<void>;
  update: (
    productId: string,
    variantId: string | null,
    quantity: number,
  ) => Promise<void>;
  remove: (productId: string, variantId: string | null) => void;
  refresh: () => void;
}
export const CartContext = createContext<CartContextValue | null>(null);
export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("CartProvider required");
  return value;
}
