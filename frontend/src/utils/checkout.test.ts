import test from "node:test";
import assert from "node:assert/strict";
import { cartFingerprint, validMoroccanPhone } from "./checkout.ts";
test("checkout fingerprints are stable across line order but change with quantities", () => {
  const a = {
    productId: "000000000000000000000001",
    variantId: null,
    quantity: 1,
  };
  const b = {
    productId: "000000000000000000000002",
    variantId: null,
    quantity: 2,
  };
  assert.equal(cartFingerprint([a, b]), cartFingerprint([b, a]));
  assert.notEqual(
    cartFingerprint([a]),
    cartFingerprint([{ ...a, quantity: 2 }]),
  );
});
test("checkout phone input accepts Moroccan formats without accepting foreign phones", () => {
  assert.equal(validMoroccanPhone("06 12 34 56 78"), true);
  assert.equal(validMoroccanPhone("+212612345678"), true);
  assert.equal(validMoroccanPhone("+33612345678"), false);
});
