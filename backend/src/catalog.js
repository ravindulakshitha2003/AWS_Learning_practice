import { MongoClient } from "mongodb";

const seedProducts = [
  {
    id: "trail-mug",
    name: "Trail Mug",
    category: "camp",
    description: "Double-wall steel mug for early starts and cold mornings.",
    priceCents: 2400,
    image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "field-pack",
    name: "Field Pack",
    category: "carry",
    description: "A weather-ready day pack with room for the essentials.",
    priceCents: 8900,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "camp-lantern",
    name: "Camp Lantern",
    category: "camp",
    description: "Warm, dimmable light for slow evenings outdoors.",
    priceCents: 4600,
    image: "https://images.unsplash.com/photo-1504851149312-7a075b496cc7?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "canvas-tote",
    name: "Canvas Tote",
    category: "carry",
    description: "Hard-wearing cotton canvas for everyday errands.",
    priceCents: 3200,
    image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85",
  },
];

let productsCollection;

export async function connectCatalog() {
  const client = new MongoClient(process.env.MONGODB_URL);
  await client.connect();
  productsCollection = client.db().collection("products");
  await productsCollection.createIndex({ id: 1 }, { unique: true });
  await productsCollection.bulkWrite(
    seedProducts.map((product) => ({
      updateOne: {
        filter: { id: product.id },
        update: { $setOnInsert: product },
        upsert: true,
      },
    })),
  );
}

export async function listProducts() {
  return productsCollection.find({}, { projection: { _id: 0 } }).sort({ name: 1 }).toArray();
}

export async function findProductsByIds(ids) {
  return productsCollection
    .find({ id: { $in: ids } }, { projection: { _id: 0 } })
    .toArray();
}

export const initialInventory = seedProducts.map(({ id }) => ({ id, quantity: 20 }));