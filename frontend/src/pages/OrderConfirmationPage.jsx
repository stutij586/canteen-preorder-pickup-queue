import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Calendar, CheckCircle2, Clock, Hash, Package, ShoppingBag, CreditCard } from "lucide-react";
import { fetchOrder } from "../services/orderService";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { formatRelativeDate } from "../utils/timezone";
import FoodImage from "../components/student/FoodImage";

const STATUS_CONFIG = {
  QUEUED: { label: "Queued", color: "text-[#FF9A3C]", bg: "bg-[#FF9A3C]/15" },
  PREPARING: { label: "Preparing", color: "text-[#FF7900]", bg: "bg-[#FF7900]/15" },
  READY: { label: "Ready for Pickup!", color: "text-[#22C55E]", bg: "bg-[#22C55E]/15" },
  COLLECTED: { label: "Collected", color: "text-[#22C55E]", bg: "bg-[#22C55E]/15" },
  CANCELLED: { label: "Cancelled", color: "text-[#E53935]", bg: "bg-[#E53935]/15" },
};

const PAYMENT_STATUS_CONFIG = {
  PENDING: { label: "Pending Payment", color: "text-[#FF9A3C]", icon: Clock },
  VERIFIED: { label: "Payment Verified", color: "text-[#22C55E]", icon: CheckCircle2 },
  FAILED: { label: "Payment Failed", color: "text-[#E53935]", icon: CreditCard },
  REFUNDED: { label: "Refunded", color: "text-[#858585]", icon: CreditCard },
};

export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!order);

  useEffect(() => {
    if (!order && orderId) {
      fetchOrder(orderId)
        .then((data) => {
          setOrder(data.order);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [orderId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <LoadingSpinner />;
  if (!order) return (
    <div className="rounded-2xl border border-[#333333] bg-[#181818] p-12 text-center">
      <p className="text-[#858585]">Order not found.</p>
    </div>
  );

  const statusCfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.QUEUED;
  const paymentStatusCfg = order.status === "CANCELLED"
    && order.payment_status === "FAILED"
    && !order.razorpay_payment_id
    ? { label: "Not charged", color: "text-[#858585]", icon: CreditCard }
    : PAYMENT_STATUS_CONFIG[order.payment_status] || PAYMENT_STATUS_CONFIG.PENDING;
  const PaymentIcon = paymentStatusCfg.icon;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Order status banner */}
      <div className="rounded-2xl border border-[#22C55E]/40 bg-[#22C55E]/10 p-6 text-center">
        <CheckCircle2 size={48} className="mx-auto text-[#22C55E]" />
        <h1 className="mt-3 text-2xl font-extrabold text-white">
          {order.payment_status === "VERIFIED" ? "Order Confirmed!" : "Order Reserved"}
        </h1>
        <p className="mt-1 text-sm text-[#B3B3B3]">
          {order.payment_status === "VERIFIED"
            ? "Your payment is confirmed and the kitchen has received your order."
            : "Your pickup slot is reserved. Complete payment before the kitchen receives your order."}
        </p>
      </div>

      {/* Order Details */}
      <div className="rounded-2xl border border-[#333333] bg-[#222222] overflow-hidden">
        <div className="grid grid-cols-2 divide-x divide-[#333333] border-b border-[#333333]">
          <div className="p-4">
            <div className="flex items-center gap-2 text-xs text-[#858585]">
              <Hash size={12} />
              Order ID
            </div>
            <p className="mt-1 text-xl font-extrabold text-[#FF7900]">#{order.id}</p>
          </div>
          <div className="p-4">
            <div className="flex items-center gap-2 text-xs text-[#858585]">
              <Calendar size={12} />
              Pickup Date
            </div>
            <p className="mt-1 text-lg font-bold text-white">
              {order.pickup_date ? formatRelativeDate(order.pickup_date) : "Today"}
            </p>
          </div>
        </div>

        {/* Pickup Time and Status Row */}
        <div className="grid grid-cols-2 divide-x divide-[#333333] border-b border-[#333333]">
          <div className="p-4">
            <div className="flex items-center gap-2 text-xs text-[#858585]">
              <Clock size={12} />
              Pickup Time
            </div>
            <p className="mt-1 text-lg font-bold text-[#FF7900]">{order.pickup_time}</p>
          </div>
          <div className="p-4">
            <div className="flex items-center gap-2 text-xs text-[#858585]">
              <PaymentIcon size={12} />
              Payment
            </div>
            <p className={`mt-1 text-sm font-bold ${paymentStatusCfg.color}`}>
              {paymentStatusCfg.label}
            </p>
          </div>
        </div>

        {/* Order Status */}
        <div className="flex items-center justify-between border-b border-[#333333] px-4 py-3">
          <span className="text-sm text-[#B3B3B3]">Order Status</span>
          <span className={`rounded-lg px-3 py-1 text-xs font-bold uppercase ${statusCfg.bg} ${statusCfg.color}`}>
            {statusCfg.label}
          </span>
        </div>

        {/* Items */}
        <div className="border-b border-[#333333]">
          <div className="flex items-center gap-2 px-4 py-3">
            <Package size={16} className="text-[#FF7900]" />
            <span className="text-sm font-semibold text-white">Items Ordered</span>
          </div>
          <ul className="divide-y divide-[#333333]">
            {order.items && order.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="flex min-w-0 items-center gap-3 text-sm text-[#B3B3B3]">
                  <FoodImage item={item} className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                  <span className="truncate">
                    {item.name}
                    <span className="ml-2 text-xs text-[#858585]">× {item.quantity}</span>
                  </span>
                </span>
                <span className="text-sm font-bold text-[#FF9A3C]">₹{item.subtotal?.toFixed(0) || "0"}</span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between bg-[#292929] px-4 py-3">
            <span className="text-sm font-semibold text-[#B3B3B3]">Total</span>
            <span className="text-lg font-extrabold text-[#FF7900]">₹{order.total_amount?.toFixed(0) || "0"}</span>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="rounded-xl border border-[#333333] bg-[#181818] p-4">
        <p className="text-sm font-semibold text-white mb-2">What happens next?</p>
        <ol className="space-y-1.5 text-sm text-[#B3B3B3] list-decimal list-inside">
          <li>Complete your payment to confirm the order.</li>
          <li>Kitchen staff will start preparing your order.</li>
          <li>You'll receive a live status update on your dashboard.</li>
          <li>When your order is <span className="text-[#22C55E] font-semibold">READY</span>, you'll be notified.</li>
          <li>Head to the counter at <span className="font-semibold text-[#FF7900]">{order.pickup_time}</span> and show Order #{order.id}.</li>
        </ol>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link to="/student/orders" className="btn-primary flex-1 py-3">
          <ShoppingBag size={17} />
          Track Orders
        </Link>
        <Link to="/student/menu" className="btn-secondary flex-1 py-3">
          Order More
        </Link>
      </div>
    </div>
  );
}
