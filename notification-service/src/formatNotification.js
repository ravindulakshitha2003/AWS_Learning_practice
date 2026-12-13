export function formatNotification(event) {
  if (
    !["OrderPlaced", "OrderStatusChanged"].includes(event?.type) ||
    typeof event.orderId !== "string"
  ) {
    throw new Error("Unsupported notification event.");
  }

  return {
    notification: event.type,
    orderId: event.orderId,
    status: typeof event.status === "string" ? event.status : undefined,
    occurredAt: typeof event.occurredAt === "string" ? event.occurredAt : undefined,
  };
}