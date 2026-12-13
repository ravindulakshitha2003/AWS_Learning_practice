import cors from "cors";
import express from "express";
import { connectCatalog, findProductsByIds, listProducts } from "./catalog.js";
import { getOrder, initializeDatabase, pool } from "./database.js";
import { placeOrder } from "./orders.js";

const app = express();
const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  process.env.FRONTEND_ORIGIN,
].filter(Boolean));

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("Origin not allowed."));
  },
}));
app.use(express.json({ limit: "32kb" }));

app.get("/health", (_request, response) => response.json({ status: "ok" }));

app.get("/api/products", async (_request, response, next) => {
  try {
    response.json(await listProducts());
  } catch (error) {
    next(error);
  }
});

app.get("/api/orders/:id", async (request, response, next) => {
  try {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(request.params.id)) {
      return response.status(404).json({ error: "Order not found." });
    }
    const order = await getOrder(request.params.id);
    if (!order) return response.status(404).json({ error: "Order not found." });
    response.json(order);
  } catch (error) {
    next(error);
  }
});

app.post("/api/orders", async (request, response, next) => {
  try {
    if (
      !Array.isArray(request.body?.items) ||
      request.body.items.some((item) => !item || typeof item.productId !== "string")
    ) {
      return response.status(400).json({ error: "Items must include product IDs." });
    }
    const products = await findProductsByIds(request.body.items.map((item) => item.productId));
    response.status(201).json(await placeOrder(products, request.body.items));
  } catch (error) {
    next(error);
  }
});

app.get("/api/recommendations", async (_request, response) => {
  try {
    const products = await listProducts();
    const modelResponse = await fetch(`${process.env.MODEL_SERVICE_URL}/recommendations`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ products }),
      signal: AbortSignal.timeout(2500),
    });
    if (!modelResponse.ok) throw new Error("Model service returned an error.");
    const { recommendations } = await modelResponse.json();
    const productsById = new Map(products.map((product) => [product.id, product]));
    response.json(recommendations.map(({ id, score }) => ({ ...productsById.get(id), score })));
  } catch {
    response.status(503).json({ error: "Recommendations are temporarily unavailable." });
  }
});

app.use((error, _request, response, _next) => {
  console.error(error.message);
  response.status(error.status ?? 500).json({ error: error.status ? error.message : "Request failed." });
});

const port = Number(process.env.PORT ?? 3000);
await connectCatalog();
await initializeDatabase();
const server = app.listen(port, () => console.log(`API listening on ${port}`));

async function shutdown() {
  server.close();
  await pool.end();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);