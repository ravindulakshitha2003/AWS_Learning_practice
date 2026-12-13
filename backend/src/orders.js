import { randomUUID } from "node:crypto";
import { pool } from "./database.js";
import { prepareOrderItems } from "./orderValidation.js";

export async function placeOrder(products, requestedItems) {
  const items = prepareOrderItems(products, requestedItems);

  const client = await pool.connect();
  const orderId = randomUUID();
  const totalCents = items.reduce(
    (total, { product, quantity }) => total + product.priceCents * quantity,
    0,
  );

  try {
    // Stock, order rows, and the publishable event must commit or roll back together.
    await client.query("BEGIN");
    for (const { product, quantity } of items) {
      const stock = await client.query(
        "UPDATE inventory SET quantity = quantity - $1 WHERE product_id = $2 AND quantity >= $1 RETURNING quantity",
        [quantity, product.id],
      );
      if (!stock.rowCount) {
        const error = new Error(`Not enough stock for ${product.name}.`);
        error.status = 409;
        throw error;
      }
    }

    await client.query(
      "INSERT INTO orders (id, status, total_cents) VALUES ($1, 'pending', $2)",
      [orderId, totalCents],
    );
    for (const { product, quantity } of items) {
      await client.query(
        "INSERT INTO order_items (order_id, product_id, name, quantity, unit_price_cents) VALUES ($1, $2, $3, $4, $5)",
        [orderId, product.id, product.name, quantity, product.priceCents],
      );
    }

    const event = {
      eventId: randomUUID(),
      type: "OrderPlaced",
      occurredAt: new Date().toISOString(),
      orderId,
      status: "pending",
    };
    await client.query(
      "INSERT INTO outbox (id, event_type, payload) VALUES ($1, $2, $3)",
      [event.eventId, event.type, event],
    );
    await client.query("COMMIT");
    return { id: orderId, status: "pending", totalCents, items };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}