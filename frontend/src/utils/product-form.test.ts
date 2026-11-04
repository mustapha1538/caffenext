import test from "node:test";
import assert from "node:assert/strict";
import { toCentimes, slugify } from "./product-form.ts";
test("MAD input preserves centimes without floating-point rounding", () => {
  assert.equal(toCentimes("149.90"), 14990);
  assert.equal(toCentimes("0.29"), 29);
  assert.equal(toCentimes("10,50"), 1050);
  assert.equal(toCentimes("7"), 700);
  for (const value of ["-1", "2.345", "1e3", "NaN", "", "9007199254740991"])
    assert.throws(() => toCentimes(value));
});
test("product names produce safe slugs", () => {
  assert.equal(
    slugify(" Café — Milk Pitcher 350 ml "),
    "cafe-milk-pitcher-350-ml",
  );
  assert.equal(slugify("../../Stock?"), "stock");
});
