import test from "node:test";
import assert from "node:assert/strict";
import {
  readSavedCart,
  lineKey,
  consumePurchasedLines,
  readProcessedOrders,
} from "./cart-storage.ts";
const id = "1234567890abcdef12345678";
test("confirmed purchases remove only bought quantities and leave later additions intact", () => {
  const lines = [
    { productId: id, variantId: null, quantity: 5 },
    { productId: "000000000000000000000001", variantId: null, quantity: 1 },
  ];
  const next = consumePurchasedLines(lines, [
    { productId: id, variantId: null, quantity: 2 },
  ]);
  assert.equal(next[0]?.quantity, 3);
  assert.equal(next[1]?.quantity, 1);
  assert.deepEqual(
    readProcessedOrders(
      JSON.stringify({ processedOrders: [id, id, "invalid"] }),
    ),
    [id],
  );
  assert.deepEqual(readProcessedOrders("bad json"), []);
});
test("saved carts retain only valid IDs, options, and integer quantities", () => {
  const result = readSavedCart(
    JSON.stringify({
      version: 1,
      items: [
        {
          productId: id.toUpperCase(),
          variantId: null,
          quantity: 2,
          priceCentimes: 1,
          name: "Untrusted name",
        },
        { productId: id, variantId: null, quantity: 3 },
        { productId: "bad", variantId: null, quantity: 1 },
        { productId: id, variantId: null, quantity: 1.5 },
      ],
    }),
  );
  assert.deepEqual(result, [{ productId: id, variantId: null, quantity: 5 }]);
  assert.equal(lineKey(result[0]!), `${id}:`);
});
test("corrupt, oversized and unsupported saved carts are discarded safely", () => {
  for (const raw of [
    null,
    "not-json",
    "null",
    JSON.stringify({ version: 2, items: [] }),
    "x".repeat(20001),
  ])
    assert.deepEqual(readSavedCart(raw), []);
  const lines = Array.from({ length: 70 }, (_, index) => ({
    productId: index.toString(16).padStart(24, "0"),
    variantId: null,
    quantity: 1,
  }));
  assert.equal(
    readSavedCart(JSON.stringify({ version: 1, items: lines })).length,
    50,
  );
  assert.equal(
    readSavedCart(
      JSON.stringify({
        version: 1,
        items: [
          { productId: id, variantId: null, quantity: 99 },
          { productId: id, variantId: null, quantity: 99 },
        ],
      }),
    )[0]?.quantity,
    99,
  );
});
