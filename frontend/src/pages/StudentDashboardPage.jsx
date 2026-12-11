import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Clock, Package, ShoppingBag, TrendingUp, Utensils, Wifi, WifiOff } from "lucide-react";
import { fetchMyOrders } from "../services/orderService";
import { fetchNotifications } from "../services/notificationService";
import OrderCard from "../components/student/OrderCard";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { useAuth } from "../context/AuthContext";
import { getSocket, isConnected } from "../services/socket";

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [socketConnected, setSocketConnected] = useState(false);
  const [connectionError, setConnectionError] = useState("");

  useEffect(() => {
    const loadData = async () => {
      try {
        const [ordersData, notifCount] = await Promise.all([
          fetchMyOrders().then((d) => d.orders || []).catch(() => []),
          fetchNotifications().then((d) => d.unread_count || 0).catch(() => 0),
        ]);
        setOrders(ordersData);
        setUnreadCount(notifCount);
        setLoading(false);
        setConnectionError("");
      } catch (err) {
        console.error("Failed to load dashboard data:", err);
        setConnectionError("Failed to load orders");
        setLoading(false);
      }
    };

    loadData();

    // Connection status handlers
    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => {
      setSocketConnected(false);
      console.log("[Student] Socket disconnected");
    };
    const handleError = (err) => {
      console.error("[Student] Socket error:", err);
      setConnectionError("Real-time connection lost. Using polling fallback.");
    };

    const handleStatusUpdate = (updatedOrder) => {
      setOrders((prev) =>
        prev.map((order) => (order.id === updatedOrder.id ? updatedOrder : order))
      );
    };
    const handleOrderPlaced = (newOrder) => {
      setOrders((prev) => [newOrder, ...prev.filter((order) => order.id !== newOrder.id)]);
    };
    const handleNotification = () => setUnreadCount((count) => count + 1);

    // Connect to socket
    const socket = getSocket();
    setSocketConnected(isConnected());

    if (socket) {
      socket.on("order_status_update", handleStatusUpdate);
      socket.on("notification", handleNotification);
      socket.on("order_placed", handleOrderPlaced);
      socket.on("connect", handleConnect);
      socket.on("disconnect", handleDisconnect);
      socket.on("connect_error", handleError);
    }

    const handlePollingOrders = (event) => setOrders(event.detail);
    const handlePollingError = (event) => handleError(event.detail);
    window.addEventListener("canteen:student-orders", handlePollingOrders);
    window.addEventListener("canteen:socket-error", handlePollingError);

    return () => {
      window.removeEventListener("canteen:student-orders", handlePollingOrders);
      window.removeEventListener("canteen:socket-error", handlePollingError);
      if (socket) {
        socket.off("order_status_update", handleStatusUpdate);
        socket.off("order_placed", handleOrderPlaced);
        socket.off("notification", handleNotification);
        socket.off("connect", handleConnect);
        socket.off("disconnect", handleDisconnect);
        socket.off("connect_error", handleError);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const totalOrders = orders.length;
  const activeOrders = orders.filter(
    (order) => !["READY", "COLLECTED", "CANCELLED"].includes(order.status)
  ).length;
  const completedOrders = orders.filter(
    (order) => ["READY", "COLLECTED"].includes(order.status)
  ).length;
  const nextPickup = orders.find(
    (order) => !["READY", "COLLECTED", "CANCELLED"].includes(order.status)
  );

  const stats = [
    {
      label: "Total Orders",
      value: totalOrders,
      icon: Package,
      color: "text-[#FF7900]",
      bg: "bg-[#FF7900]/15",
      card: "card-surface",
    },
    {
      label: "Active Orders",
      value: activeOrders,
      icon: TrendingUp,
      color: "text-[#FF9A3C]",
      bg: "bg-[#FF9A3C]/15",
      card: "card-elevated",
    },
    {
      label: "Completed",
      value: completedOrders,
      icon: Utensils,
      color: "text-[#22C55E]",
      bg: "bg-[#22C55E]/15",
      card: "card-surface",
    },
    {
      label: "Notifications",
      value: unreadCount,
      icon: Bell,
      color: unreadCount > 0 ? "text-[#E53935]" : "text-[#858585]",
      bg: unreadCount > 0 ? "bg-[#E53935]/15" : "bg-[#333333]/50",
      card: "card-elevated",
    },
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">
            Welcome back, {user?.name?.split(" ")[0]}! 👋
          </h1>
          <p className="text-sm text-[#B3B3B3]">
            Here's your ordering overview. Place a new order anytime.
          </p>
        </div>
        <Link to="/student/menu" className="btn-primary self-start">
          <ShoppingBag size={17} />
          Order Food
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className={`${stat.card} p-5`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#858585]">
                  {stat.label}
                </span>
                <div className={`rounded-xl p-2 ${stat.bg}`}>
                  <Icon size={18} className={stat.color} />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-white">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Next Pickup */}
      {nextPickup && (
        <div className="rounded-2xl border border-[#FF7900]/30 bg-[#FF7900]/5 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF7900]/20">
              <Clock size={20} className="text-[#FF7900]" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#858585]">
                Next Pickup
              </p>
              <p className="text-lg font-bold text-white">
                Order #{nextPickup.id} ·{" "}
                <span className="text-[#FF7900]">{nextPickup.pickup_time}</span>
              </p>
            </div>
            <span className="ml-auto rounded-lg bg-[#FF9A3C]/15 px-3 py-1 text-xs font-bold uppercase text-[#FF9A3C]">
              {nextPickup.status}
            </span>
          </div>
        </div>
      )}

      {/* Recent Orders */}
      {orders.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#858585]">
              Recent Orders
            </h2>
            <Link
              to="/student/orders"
              className="text-xs font-semibold text-[#FF7900] hover:text-[#FF9A3C]"
            >
              View All →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {orders.slice(0, 4).map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        </section>
      )}

      {orders.length === 0 && (
        <div className="rounded-2xl border border-[#333333] bg-[#181818] p-12 text-center">
          <ShoppingBag size={48} className="mx-auto text-[#333333]" />
          <p className="mt-3 text-sm text-[#858585]">No orders yet.</p>
          <p className="mb-5 text-xs text-[#333333]">Start by browsing the menu and placing your first order.</p>
          <Link to="/student/menu" className="btn-primary">
            Browse Menu
          </Link>
        </div>
      )}
    </div>
  );
}
