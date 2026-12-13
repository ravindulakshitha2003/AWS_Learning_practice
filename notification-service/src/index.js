import amqp from "amqplib";
import { formatNotification } from "./formatNotification.js";

const exchange = "ecommerce.events";
const queue = "notifications.delivery";

async function connectRabbit() {
  for (let attempt = 1; attempt <= 20; attempt += 1) {
    try {
      return await amqp.connect(process.env.RABBITMQ_URL);
    } catch (error) {
      if (attempt === 20) throw error;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
}

const connection = await connectRabbit();
const channel = await connection.createChannel();

await channel.assertExchange(exchange, "topic", { durable: true });
await channel.assertQueue(queue, { durable: true });
await channel.bindQueue(queue, exchange, "order.*");
await channel.prefetch(10);

// Logging is the MVP delivery adapter; acknowledge only after the record is emitted.
await channel.consume(queue, (message) => {
  if (!message) return;
  try {
    const event = JSON.parse(message.content.toString());
    console.log(JSON.stringify(formatNotification(event)));
    channel.ack(message);
  } catch (error) {
    console.error("Notification event could not be handled:", error.message);
    channel.nack(message, false, false);
  }
});

console.log("Notification service listening for order events");