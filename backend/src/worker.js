import { randomUUID } from "node:crypto";
import amqp from "amqplib";
import { initializeDatabase, pool } from "./database.js";

const exchange = "ecommerce.events";
const orderQueue = "orders.processing";
const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function connectRabbit() {
  for (let attempt = 1; attempt <= 20; attempt += 1) {
    try {
      return await amqp.connect(process.env.RABBITMQ_URL);
    } catch (error) {
      if (attempt === 20) throw error;
      await sleep(500);
    }
  }
}

async function publishOutbox(channel) {
  const result = await pool.query(
    "SELECT id, event_type, payload FROM outbox WHERE published_at IS NULL ORDER BY created_at LIMIT 50",
  );

  for (const event of result.rows) {
    await new Promise((resolve, reject) => {
      channel.publish(
        exchange,
        event.event_type === "OrderPlaced" ? "order.placed" : "order.status_changed",
        Buffer.from(JSON.stringify(event.payload)),
        { persistent: true, contentType: "application/json", messageId: event.id },
        (error) => (error ? reject(error) : resolve()),
      );
    });
    await pool.query("UPDATE outbox SET published_at = NOW() WHERE id = $1", [event.id]);
  }
}

async function processOrder(event) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const updated = await client.query(
      "UPDATE orders SET status = 'confirmed' WHERE id = $1 AND status = 'pending' RETURNING id",
      [event.orderId],
    );
    if (updated.rowCount) {
      const statusEvent = {
        eventId: randomUUID(),
        type: "OrderStatusChanged",
        occurredAt: new Date().toISOString(),
        orderId: event.orderId,
        status: "confirmed",
      };
      await client.query(
        "INSERT INTO outbox (id, event_type, payload) VALUES ($1, $2, $3)",
        [statusEvent.eventId, statusEvent.type, statusEvent],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

await initializeDatabase();
const rabbit = await connectRabbit();
const channel = await rabbit.createConfirmChannel();
await channel.assertExchange(exchange, "topic", { durable: true });
await channel.assertQueue(orderQueue, { durable: true });
await channel.bindQueue(orderQueue, exchange, "order.placed");
await channel.prefetch(1);

await channel.consume(orderQueue, async (message) => {
  if (!message) return;
  try {
    await processOrder(JSON.parse(message.content.toString()));
    channel.ack(message);
  } catch (error) {
    console.error("Order processing failed:", error.message);
    channel.nack(message, false, true);
  }
});

console.log("Order worker listening for order.placed events");
while (true) {
  try {
    await publishOutbox(channel);
  } catch (error) {
    console.error("Outbox publish failed:", error.message);
  }
  await sleep(500);
}