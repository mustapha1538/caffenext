import type { CartLine } from "../types/cart";
export const cartStorageKey = "caffenext.cart.v1";
export const lineKey = (line: Pick<CartLine, "productId" | "variantId">) =>
  `${line.productId}:${line.variantId ?? ""}`;
export function readSavedCart(raw: string | null): CartLine[] {
  if (!raw || raw.length > 20000) return [];
  try {
    const data = JSON.parse(raw);
    if (data?.version !== 1 || !Array.isArray(data.items)) return [];
    const lines = new Map<string, CartLine>();
    for (const item of data.items.slice(0, 100)) {
      if (
        !item ||
        typeof item.productId !== "string" ||
        !/^[a-f\d]{24}$/i.test(item.productId) ||
        (item.variantId !== null &&
          (typeof item.variantId !== "string" ||
            !/^[a-f\d]{24}$/i.test(item.variantId))) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 99
      )
        continue;
      const line = {
        productId: item.productId.toLowerCase(),
        variantId: item.variantId?.toLowerCase() ?? null,
        quantity: item.quantity,
      };
      const key = lineKey(line);
      if (!lines.has(key) && lines.size >= 50) continue;
      lines.set(key, {
        ...line,
        quantity: Math.min(99, (lines.get(key)?.quantity ?? 0) + line.quantity),
      });
    }
    return [...lines.values()];
  } catch {
    return [];
  }
}
export function readProcessedOrders(raw: string | null): string[] {
  try {
    const values = JSON.parse(raw ?? "null")?.processedOrders;
    return Array.isArray(values)
      ? [
          ...new Set(
            values.filter(
              (value: unknown): value is string =>
                typeof value === "string" && /^[a-f\d]{24}$/i.test(value),
            ),
          ),
        ].slice(-20)
      : [];
  } catch {
    return [];
  }
}
export function consumePurchasedLines(
  lines: CartLine[],
  purchased: CartLine[],
): CartLine[] {
  const quantities = new Map(
    purchased.map((line) => [lineKey(line), line.quantity]),
  );
  return lines
    .map((line) => ({
      ...line,
      quantity: Math.max(
        0,
        line.quantity - (quantities.get(lineKey(line)) ?? 0),
      ),
    }))
    .filter((line) => line.quantity > 0);
}
