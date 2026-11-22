import type { CartLine } from "../types/cart";
const key = "caffenext.checkout-attempt.v1";
export function cartFingerprint(items: CartLine[]) {
  return JSON.stringify(
    [...items]
      .sort((a, b) =>
        (a.productId + String(a.variantId)).localeCompare(
          b.productId + String(b.variantId),
        ),
      )
      .map((line) => ({
        productId: line.productId,
        variantId: line.variantId,
        quantity: line.quantity,
      })),
  );
}
export function checkoutAttempt(userId: string, items: CartLine[]): string {
  const fingerprint = cartFingerprint(items);
  try {
    const prior = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (
      prior?.userId === userId &&
      prior.fingerprint === fingerprint &&
      typeof prior.id === "string" &&
      /^[a-f\d-]{36}$/i.test(prior.id) &&
      Date.now() - prior.createdAt < 86400000
    )
      return prior.id;
  } catch {}
  const id = crypto.randomUUID();
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({ id, userId, fingerprint, createdAt: Date.now() }),
    );
  } catch {}
  return id;
}
export function clearCheckoutAttempt(id: string) {
  try {
    if (JSON.parse(sessionStorage.getItem(key) ?? "null")?.id === id)
      sessionStorage.removeItem(key);
  } catch {}
}
export function validMoroccanPhone(value: string) {
  let phone = value.trim().replace(/[\s()-]/g, "");
  if (phone.startsWith("00")) phone = "+" + phone.slice(2);
  return /^0[5-8]\d{8}$/.test(phone) || /^\+212[5-8]\d{8}$/.test(phone);
}
export function formatOrderDate(value: string) {
  return new Intl.DateTimeFormat("fr-MA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Casablanca",
  }).format(new Date(value));
}
