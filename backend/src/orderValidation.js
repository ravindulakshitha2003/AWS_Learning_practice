export function prepareOrderItems(products, requestedItems) {
  const fail = (message) => {
    const error = new Error(message);
    error.status = 400;
    throw error;
  };

  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    fail("Add at least one item to the order.");
  }

  const productById = new Map(products.map((product) => [product.id, product]));
  const seenIds = new Set();
  return requestedItems.map((item) => {
    if (!item || typeof item.productId !== "string") {
      fail("Each item must include a product ID.");
    }
    if (seenIds.has(item.productId)) {
      fail("Each product may appear only once in an order.");
    }
    seenIds.add(item.productId);

    const product = productById.get(item.productId);
    if (!product) fail(`Unknown product: ${item.productId}`);
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
      fail("Each quantity must be an integer from 1 to 20.");
    }
    return { product, quantity: item.quantity };
  });
}