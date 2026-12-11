import api from "./api";

export async function placeOrder(payload, idempotencyKey) {
  const { data } = await api.post("/orders", payload, {
    headers: { "Idempotency-Key": idempotencyKey },
  });
  return data; // { message, order }
}

export async function fetchMyOrders() {
  const { data } = await api.get("/orders/my");
  return data; // { orders: [...] }
}

export async function fetchOrder(orderId) {
  const { data } = await api.get(`/orders/${orderId}`);
  return data; // { order }
}

export async function fetchKitchenOrders() {
  const { data } = await api.get("/kitchen/orders");
  return data; // { orders: { QUEUED, PREPARING, READY }, stats }
}

export async function updateOrderStatus(orderId, status) {
  const { data } = await api.patch(`/kitchen/orders/${orderId}/status`, { status });
  return data; // { message, order }
}

export async function cancelOrder(orderId) {
  const { data } = await api.post(`/orders/${orderId}/cancel`);
  return data; // { message, order }
}
