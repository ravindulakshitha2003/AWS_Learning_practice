import assert from "node:assert/strict";
import test from "node:test";
import { formatNotification } from "../src/formatNotification.js";

test("formats order placement without including unrelated fields", () => {
  assert.deepEqual(
    formatNotification({
      type: "OrderPlaced",
      orderId: "order-1",
      status: "pending",
      occurredAt: "2026-12-11T00:00:00.000Z",
      customerEmail: "not-logged@example.com",
    }),
    {
      notification: "OrderPlaced",
      orderId: "order-1",
      status: "pending",
      occurredAt: "2026-12-11T00:00:00.000Z",
    },
  );
});

test("formats status changes and rejects unsupported event payloads", () => {
  assert.equal(
    formatNotification({ type: "OrderStatusChanged", orderId: "order-2", status: "confirmed" }).status,
    "confirmed",
  );
  assert.throws(() => formatNotification({ type: "Unknown", orderId: "order-3" }), /Unsupported/);
  assert.throws(() => formatNotification({ type: "OrderPlaced" }), /Unsupported/);
});