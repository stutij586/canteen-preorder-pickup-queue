import { useEffect, useState } from "react";
import { Bell, BellOff, CheckCheck, Package } from "lucide-react";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService";
import { getSocket } from "../services/socket";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";
import { formatIST } from "../utils/timezone";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const data = await fetchNotifications();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();

    const socket = getSocket();
    if (!socket) return;

    const handleNotification = (newNotif) => {
      setNotifications((prev) => [
        { ...newNotif, is_read: false },
        ...prev,
      ]);
      setUnreadCount((c) => c + 1);
    };

    socket.on("notification", handleNotification);
    return () => socket.off("notification", handleNotification);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {/* silent */}
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {/* silent */}
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-extrabold text-white">Notifications</h1>
          {unreadCount > 0 && (
            <span className="rounded-full bg-[#E53935] px-2.5 py-0.5 text-xs font-bold text-white">
              {unreadCount} new
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-2 rounded-xl border border-[#333333] bg-[#222222] px-4 py-2.5 text-sm font-semibold text-[#B3B3B3] hover:border-[#FF7900] hover:text-white transition-colors"
          >
            <CheckCheck size={15} />
            Mark All Read
          </button>
        )}
      </div>

      <ErrorMessage message={error} />

      {notifications.length === 0 ? (
        <div className="rounded-2xl border border-[#333333] bg-[#181818] p-12 text-center">
          <BellOff size={48} className="mx-auto text-[#333333]" />
          <p className="mt-3 text-sm text-[#858585]">No notifications yet.</p>
          <p className="text-xs text-[#333333]">You'll be notified when your order is ready.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {notifications.map((notif) => (
            <li
              key={notif.id}
              className={`flex items-start gap-4 rounded-2xl border p-4 transition-colors ${
                notif.is_read
                  ? "border-[#333333] bg-[#1A1A1A]"
                  : "border-[#FF7900]/30 bg-[#FF7900]/5"
              }`}
            >
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  notif.is_read ? "bg-[#222222]" : "bg-[#FF7900]/15"
                }`}
              >
                {notif.is_read ? (
                  <Bell size={18} className="text-[#858585]" />
                ) : (
                  <Package size={18} className="text-[#FF7900]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-sm ${notif.is_read ? "text-[#B3B3B3]" : "font-semibold text-white"}`}>
                  {notif.message}
                </p>
                <p className="mt-1 text-xs text-[#858585]">
                  {notif.created_at
                    ? formatIST(notif.created_at, {
                        day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                      })
                    : ""}
                </p>
              </div>
              {!notif.is_read && (
                <button
                  onClick={() => handleMarkRead(notif.id)}
                  className="shrink-0 rounded-lg border border-[#333333] bg-[#222222] px-2.5 py-1 text-xs font-semibold text-[#B3B3B3] hover:border-[#FF7900] hover:text-white transition-colors"
                >
                  Read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
