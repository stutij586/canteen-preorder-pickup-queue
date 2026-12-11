import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { fetchMyOrders, cancelOrder } from "../services/orderService";
import OrderCard from "../components/student/OrderCard";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";
import { useAuth } from "../context/AuthContext";
import { getSocket } from "../services/socket";
import { Link } from "react-router-dom";

export default function OrderHistoryPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const loadOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError("");
    try {
      const data = await fetchMyOrders();
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load orders.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) {
      return;
    }

    try {
      await cancelOrder(orderId);
      // Update the order in the list
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: "CANCELLED", payment_status: "FAILED" } : o))
      );
    } catch (err) {
      setError(err.response?.data?.error || "Failed to cancel order.");
    }
  };

  useEffect(() => {
    loadOrders();

    const socket = getSocket();
    const handleStatusUpdate = (updatedOrder) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
      );
    };
    const handleOrderPlaced = (newOrder) => {
      setOrders((prev) => [newOrder, ...prev.filter((order) => order.id !== newOrder.id)]);
    };
    const handlePollingOrders = (event) => setOrders(event.detail);
    const handlePollingError = (event) => {
      setError(event.detail?.response?.data?.error || "Order updates are temporarily unavailable.");
    };

    if (socket) {
      socket.on("order_status_update", handleStatusUpdate);
      socket.on("order_placed", handleOrderPlaced);
    }
    window.addEventListener("canteen:student-orders", handlePollingOrders);
    window.addEventListener("canteen:socket-error", handlePollingError);

    return () => {
      window.removeEventListener("canteen:student-orders", handlePollingOrders);
      window.removeEventListener("canteen:socket-error", handlePollingError);
      if (socket) {
        socket.off("order_status_update", handleStatusUpdate);
        socket.off("order_placed", handleOrderPlaced);
      }
    };
  }, []);

  const active = orders.filter(
    (order) => !["READY", "COLLECTED", "CANCELLED"].includes(order.status)
  );
  const completed = orders.filter((o) => o.status === "READY" || o.status === "COLLECTED");
  const cancelled = orders.filter((o) => o.status === "CANCELLED");

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">My Orders</h1>
          <p className="text-sm text-[#B3B3B3]">Live order tracking with real-time status updates.</p>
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

      <ErrorMessage message={error} />

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-[#333333] bg-[#181818] p-12 text-center">
          <p className="text-[#858585] mb-3">No orders yet.</p>
          <Link to="/student/menu" className="btn-primary">
            Browse Menu
          </Link>
        </div>
      ) : (
        <>
          {/* Active Orders */}
          {active.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#FF7900]">
                Active Orders ({active.length})
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {active.map((order) => (
                  <OrderCard key={order.id} order={order} onCancel={handleCancelOrder} />
                ))}
              </div>
            </section>
          )}

          {/* Cancelled Orders */}
          {cancelled.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#E53935]">
                Cancelled ({cancelled.length})
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {cancelled.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </div>
            </section>
          )}

          {/* Completed Orders */}
          {completed.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#22C55E]">
                Completed ({completed.length})
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {completed.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
