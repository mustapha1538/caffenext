import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/cart-context";
import { lineKey } from "../utils/cart-storage";

// "Acheter maintenant": put the item in the cart (unless it is already there) and go straight to checkout.
export function useBuyNow() {
  const cart = useCart();
  const navigate = useNavigate();
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState("");
  async function buyNow(
    productId: string,
    variantId: string | null,
    quantity = 1,
  ) {
    setError("");
    setBuying(true);
    try {
      const already = cart.lines.some(
        (line) => lineKey(line) === lineKey({ productId, variantId }),
      );
      if (!already) await cart.add(productId, variantId, quantity, { silent: true });
      navigate("/checkout");
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBuying(false);
    }
  }
  return { buyNow, buying, error };
}
