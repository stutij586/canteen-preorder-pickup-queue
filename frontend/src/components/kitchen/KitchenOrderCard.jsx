import { useState } from "react";
import { ChefHat, CheckCircle2, Clock, Hash, Package } from "lucide-react";
import { updateOrderStatus } from "../../services/orderService";
import { formatIST } from "../../utils/timezone";
import FoodImage from "../student/FoodImage";

const STATUS_CONFIG = {
  QUEUED: {
    label: "Queued",
    color: "text-[#FF9A3C]",
    bg: "bg-[#FF9A3C]/15",
    border: "border-[#FF9A3C]/40",
    nextAction: "Start Preparing",
    nextStatus: "PREPARING",
    actionColor: "bg-[#FF7900] text-[#101010] hover:bg-[#FF9A3C] hover:shadow-orange-glow",
    ActionIcon: ChefHat,
  },
  PREPARING: {
    label: "Preparing",
    color: "text-[#FF7900]",
    bg: "bg-[#FF7900]/15",
    border: "border-[#FF7900]/40",
    nextAction: "Mark Ready",
    nextStatus: "READY",
    actionColor: "bg-[#22C55E] text-[#101010] hover:bg-[#16a34a]",
    ActionIcon: CheckCircle2,
  },
  READY: {
    label: "Ready for Pickup",
    color: "text-[#22C55E]",
    bg: "bg-[#22C55E]/15",
    border: "border-[#22C55E]/40",
    nextAction: null,
    nextStatus: null,
    actionColor: "",
    ActionIcon: null,
  },
};

export default function KitchenOrderCard({ order, onStatusUpdated }) {
  const [loading, setLoading] = useState(false);
  const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.QUEUED;

  const handleAdvance = async () => {
    if (!cfg.nextStatus) return;
    setLoading(true);
    try {
      const result = await updateOrderStatus(order.id, cfg.nextStatus);
      onStatusUpdated(result.order);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to update status.");
    } finally {
      setLoading(false);
    }
  };

  const formattedTime = order.created_at
    ? formatIST(order.created_at, {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div className={`flex flex-col rounded-2xl border ${cfg.border} bg-[#222222] overflow-hidden`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#333333] px-4 py-3">
        <div className="flex items-center gap-2">
          <Hash size={14} className="text-[#858585]" />
          <span className="text-sm font-bold text-white">Order #{order.id}</span>
          <span className={`rounded-lg px-2 py-0.5 text-[10px] font-bold uppercase ${cfg.bg} ${cfg.color}`}>
            {cfg.label}
          </span>
        </div>
        <span className="text-xs text-[#858585]">{formattedTime}</span>
      </div>

      {/* Student & Pickup */}
      <div className="grid grid-cols-2 divide-x divide-[#333333] border-b border-[#333333]">
        <div className="px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#858585]">Student</p>
          <p className="mt-0.5 text-sm font-semibold text-white truncate">{order.student_name}</p>
        </div>
        <div className="px-4 py-3">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#858585]">
            <Clock size={11} />
            Pickup Time
          </div>
          <p className="mt-0.5 text-sm font-bold text-[#FF7900]">{order.pickup_time}</p>
        </div>
      </div>

      {/* Items */}
      <div className="flex-1 px-4 py-3">
        <div className="flex items-start gap-2">
          <Package size={15} className="mt-0.5 shrink-0 text-[#858585]" />
          <ul className="space-y-1">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-2 text-sm text-[#B3B3B3]">
                <FoodImage item={item} className="h-8 w-8 rounded-md object-cover" />
                <span className="font-semibold text-white">{item.name}</span>
                <span className="ml-2 rounded bg-[#333333] px-1.5 py-0.5 text-xs text-[#B3B3B3]">
                  ×{item.quantity}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-[#333333] px-4 py-3">
        <span className="text-lg font-extrabold text-[#FF7900]">
          ₹{order.total_amount.toFixed(0)}
        </span>
        {cfg.nextAction && cfg.ActionIcon && (
          <button
            onClick={handleAdvance}
            disabled={loading}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all disabled:opacity-50 ${cfg.actionColor}`}
          >
            {loading ? (
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
            ) : (
              <cfg.ActionIcon size={15} />
            )}
            {loading ? "Updating..." : cfg.nextAction}
          </button>
        )}
        {!cfg.nextAction && (
          <span className="rounded-xl bg-[#22C55E]/15 px-3 py-1.5 text-xs font-bold text-[#22C55E]">
            ✓ Collected
          </span>
        )}
      </div>
    </div>
  );
}
