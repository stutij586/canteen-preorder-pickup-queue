import { useCallback, useEffect, useState } from "react";
import { ChefHat, CheckCircle2, Clock, RefreshCw, TrendingUp, Zap, Wifi, WifiOff } from "lucide-react";
import { fetchKitchenOrders } from "../services/orderService";
import KitchenOrderCard from "../components/kitchen/KitchenOrderCard";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";
import { getSocket, isConnected } from "../services/socket";

export default function KitchenDashboardPage() {
  const [data, setData] = useState({ orders: { QUEUED: [], PREPARING: [], READY: [] }, stats: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [newOrderFlash, setNewOrderFlash] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [connectionError, setConnectionError] = useState("");

  const loadOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError("");
    try {
      const result = await fetchKitchenOrders();
      setData(result);
      setConnectionError("");
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load orders.");
      setConnectionError(err.response?.data?.error || "Connection issue detected");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();

    // Connection status handlers
    const handleConnect = () => {
      setSocketConnected(true);
      setConnectionError("");
    };

    const handleDisconnect = (reason) => {
      setSocketConnected(false);
      console.log(`[Kitchen] Socket disconnected: ${reason}`);
    };

    const handleError = (err) => {
      setConnectionError("Real-time connection lost. Using polling fallback.");
      console.error("[Kitchen] Socket error:", err);
    };

    // Socket event handlers
    const handleNewOrder = (newOrder) => {
      setData((prev) => ({
        ...prev,
        orders: {
          ...prev.orders,
          QUEUED: [newOrder, ...(prev.orders.QUEUED || [])],
        },
        stats: {
          ...prev.stats,
          total: (prev.stats.total || 0) + 1,
          queued: (prev.stats.queued || 0) + 1,
        },
      }));
      // Flash effect for new orders
      setNewOrderFlash(true);
      setTimeout(() => setNewOrderFlash(false), 3000);
    };

    const handleOrderUpdated = () => {
      loadOrders(true);
    };

    // Connect to socket
    const socket = getSocket();
    setSocketConnected(isConnected());

    if (socket) {
      // New order arrives from a student
      socket.on("new_order", handleNewOrder);

      // Another staff tab updated an order
      socket.on("order_updated", handleOrderUpdated);
      socket.on("connect", handleConnect);
      socket.on("disconnect", handleDisconnect);
      socket.on("connect_error", handleError);
    }

    const handlePollingOrders = (event) => setData(event.detail);
    const handlePollingError = (event) => handleError(event.detail);
    window.addEventListener("canteen:kitchen-orders", handlePollingOrders);
    window.addEventListener("canteen:socket-error", handlePollingError);

    return () => {
      window.removeEventListener("canteen:kitchen-orders", handlePollingOrders);
      window.removeEventListener("canteen:socket-error", handlePollingError);
      if (socket) {
        socket.off("new_order", handleNewOrder);
        socket.off("order_updated", handleOrderUpdated);
        socket.off("connect", handleConnect);
        socket.off("disconnect", handleDisconnect);
        socket.off("connect_error", handleError);
      }
    };
  }, [loadOrders]);

  const handleStatusUpdated = useCallback((updatedOrder) => {
    setData((prev) => {
      const newOrders = {
        QUEUED: prev.orders.QUEUED.filter((o) => o.id !== updatedOrder.id),
        PREPARING: prev.orders.PREPARING.filter((o) => o.id !== updatedOrder.id),
        READY: prev.orders.READY.filter((o) => o.id !== updatedOrder.id),
      };
      if (updatedOrder.status in newOrders) {
        newOrders[updatedOrder.status] = [updatedOrder, ...newOrders[updatedOrder.status]];
      }
      const stats = {
        total: prev.stats.total || 0,
        queued: newOrders.QUEUED.length,
        preparing: newOrders.PREPARING.length,
        ready: newOrders.READY.length,
      };
      return { orders: newOrders, stats };
    });
  }, []);

  const statCards = [
    {
      label: "Total Orders",
      value: data.stats.total || 0,
      icon: TrendingUp,
      color: "text-[#FF7900]",
      bg: "bg-[#FF7900]/15",
      card: "card-surface",
    },
    {
      label: "Queued",
      value: data.stats.queued || 0,
      icon: Clock,
      color: "text-[#FF9A3C]",
      bg: "bg-[#FF9A3C]/15",
      card: "card-elevated",
    },
    {
      label: "Preparing",
      value: data.stats.preparing || 0,
      icon: Zap,
      color: "text-[#FF7900]",
      bg: "bg-[#FF7900]/15",
      card: "card-surface",
    },
    {
      label: "Ready",
      value: data.stats.ready || 0,
      icon: CheckCircle2,
      color: "text-[#22C55E]",
      bg: "bg-[#22C55E]/15",
      card: "card-elevated",
    },
  ];

  if (loading) return <LoadingSpinner />;

  const totalActive = (data.stats.queued || 0) + (data.stats.preparing || 0) + (data.stats.ready || 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E53935]/15">
            <ChefHat size={22} className="text-[#E53935]" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white">Kitchen Command</h1>
            <p className="text-sm text-[#B3B3B3]">Manage incoming orders and preparation workflow.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Connection Status Indicator */}
          <div className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold ${
            socketConnected
              ? "bg-[#22C55E]/15 text-[#22C55E]"
              : "bg-[#FF7900]/15 text-[#FF9A3C]"
          }`}>
            {socketConnected ? (
              <>
                <Wifi size={14} />
                <span>Live</span>
              </>
            ) : (
              <>
                <WifiOff size={14} />
                <span>Polling</span>
              </>
            )}
          </div>
          <button
            onClick={() => loadOrders(true)}
            disabled={refreshing}
            className="flex items-center gap-2 rounded-xl border border-[#333333] bg-[#222222] px-4 py-2.5 text-sm font-semibold text-[#B3B3B3] hover:border-[#FF7900] hover:text-white transition-colors disabled:opacity-50"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Connection Error Alert */}
      {connectionError && !loading && (
        <div className="rounded-xl border border-[#FF9A3C]/30 bg-[#FF9A3C]/10 px-4 py-3 flex items-center gap-3">
          <WifiOff size={16} className="text-[#FF9A3C]" />
          <p className="text-sm text-[#FF9A3C]">{connectionError}</p>
          <button
            onClick={() => loadOrders(true)}
            className="ml-auto text-xs font-semibold text-[#FF7900] hover:text-[#FF9A3C]"
          >
            Retry
          </button>
        </div>
      )}

      {/* New order flash */}
      {newOrderFlash && (
        <div className="rounded-2xl border border-[#22C55E]/40 bg-[#22C55E]/10 px-5 py-4 flex items-center gap-3 animate-pulse">
          <div className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
          <p className="text-sm font-bold text-[#22C55E]">🔔 New order received! Check the queue below.</p>
        </div>
      )}

      <ErrorMessage message={error} />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => {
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

      {/* Order Sections */}
      {totalActive === 0 ? (
        <div className="rounded-2xl border border-[#333333] bg-[#181818] p-12 text-center">
          <ChefHat size={48} className="mx-auto text-[#333333]" />
          <p className="mt-3 text-sm text-[#858585]">No active orders right now.</p>
          <p className="text-xs text-[#333333]">New orders will appear here automatically.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {/* QUEUED */}
          {data.orders.QUEUED.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FF9A3C]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#FF9A3C]">
                  Queued ({data.orders.QUEUED.length})
                </h2>
                <span className="text-xs text-[#858585]">— Waiting to start</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.orders.QUEUED.map((order) => (
                  <KitchenOrderCard
                    key={order.id}
                    order={order}
                    onStatusUpdated={handleStatusUpdated}
                  />
                ))}
              </div>
            </section>
          )}

          {/* PREPARING */}
          {data.orders.PREPARING.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#FF7900]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#FF7900]">
                  Preparing ({data.orders.PREPARING.length})
                </h2>
                <span className="text-xs text-[#858585]">— Currently being made</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.orders.PREPARING.map((order) => (
                  <KitchenOrderCard
                    key={order.id}
                    order={order}
                    onStatusUpdated={handleStatusUpdated}
                  />
                ))}
              </div>
            </section>
          )}

          {/* READY */}
          {data.orders.READY.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#22C55E]">
                  Ready for Pickup ({data.orders.READY.length})
                </h2>
                <span className="text-xs text-[#858585]">— Student notified</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.orders.READY.map((order) => (
                  <KitchenOrderCard
                    key={order.id}
                    order={order}
                    onStatusUpdated={handleStatusUpdated}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
