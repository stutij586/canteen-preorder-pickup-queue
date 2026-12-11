import api from "./api";

export async function fetchNotifications() {
  const { data } = await api.get("/notifications");
  return data; // { notifications: [...], unread_count }
}

export async function markNotificationRead(notificationId) {
  const { data } = await api.patch(`/notifications/${notificationId}/read`);
  return data;
}

export async function markAllNotificationsRead() {
  const { data } = await api.patch("/notifications/read-all");
  return data;
}
