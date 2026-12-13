import assert from "node:assert/strict";
import test from "node:test";
import { prepareOrderItems } from "../src/orderValidation.js";

const products = [
  { id: "mug", name: "Mug", priceCents: 1200 },
  { id: "pack", name: "Pack", priceCents: 5000 },
];

test("prepares known products with valid quantities", () => {
  assert.deepEqual(prepareOrderItems(products, [{ productId: "mug", quantity: 2 }]), [
    { product: products[0], quantity: 2 },
  ]);
});

test("rejects empty or malformed orders", () => {
  for (const items of [[], null, [{ productId: "mug", quantity: 0 }]]) {
    assert.throws(() => prepareOrderItems(products, items), { status: 400 });
  }
});

test("rejects unknown and duplicate product IDs", () => {
  assert.throws(
    () => prepareOrderItems(products, [{ productId: "unknown", quantity: 1 }]),
    /Unknown product/,
  );
  assert.throws(
    () =>
      prepareOrderItems(products, [
        { productId: "mug", quantity: 1 },
        { productId: "mug", quantity: 2 },
      ]),
    /only once/,
  );
});