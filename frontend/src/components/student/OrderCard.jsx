import { Clock, Hash, Package, XCircle, AlertTriangle } from "lucide-react";
import { formatIST, formatRelativeDate } from "../../utils/timezone";
import FoodImage from "./FoodImage";

const STATUS_CONFIG = {
  QUEUED: {
    label: "Queued",
    color: "text-[#FF9A3C]",
    bg: "bg-[#FF9A3C]/15",
    border: "border-[#FF9A3C]/30",
    dot: "bg-[#FF9A3C]",
  },
  PREPARING: {
    label: "Preparing",
    color: "text-[#FF7900]",
    bg: "bg-[#FF7900]/15",
    border: "border-[#FF7900]/30",
    dot: "bg-[#FF7900] animate-pulse",
  },
  READY: {
    label: "Ready for Pickup",
    color: "text-[#22C55E]",
    bg: "bg-[#22C55E]/15",
    border: "border-[#22C55E]/30",
    dot: "bg-[#22C55E]",
  },
  COLLECTED: {
    label: "Collected",
    color: "text-[#22C55E]",
    bg: "bg-[#22C55E]/15",
    border: "border-[#22C55E]/30",
    dot: "bg-[#22C55E]",
  },
  CANCELLED: {
    label: "Cancelled",
    color: "text-[#E53935]",
    bg: "bg-[#E53935]/15",
    border: "border-[#E53935]/30",
    dot: "bg-[#E53935]",
  },
};

const PAYMENT_STATUS_CONFIG = {
  PENDING: { label: "Pending", color: "text-[#FF9A3C]" },
  VERIFIED: { label: "Paid", color: "text-[#22C55E]" },
  FAILED: { label: "Failed", color: "text-[#E53935]" },
  REFUNDED: { label: "Refunded", color: "text-[#858585]" },
};

export default function OrderCard({ order, onCancel }) {
  const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.QUEUED;
  const paymentCfg = order.status === "CANCELLED"
    && order.payment_status === "FAILED"
    && !order.razorpay_payment_id
    ? { label: "Not charged", color: "text-[#858585]" }
    : PAYMENT_STATUS_CONFIG[order.payment_status] || PAYMENT_STATUS_CONFIG.PENDING;

  const canCancel = order.status === "QUEUED"
    && order.payment_status !== "VERIFIED"
    && !order.payment_attempt_open;

  const formattedDate = order.created_at
    ? formatIST(order.created_at, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div className={`rounded-2xl border ${cfg.border} bg-[#222222] overflow-hidden relative`}>
      {/* Cancellation overlay */}
      {order.status === "CANCELLED" && (
        <div className="absolute inset-0 bg-[#E53935]/5 flex items-center justify-center z-10">
          <div className="bg-[#E53935]/90 rounded-full p-3">
            <XCircle size={32} className="text-white" />
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[#333333] px-4 py-3">
        <div className="flex items-center gap-2">
          <Hash size={14} className="text-[#858585]" />
          <span className="text-sm font-bold text-white">Order #{order.id}</span>
        </div>
        <div className="flex items-center gap-2">
          {order.status === "CANCELLED" ? (
            <span className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 ${cfg.bg}`}>
              <XCircle size={12} className={cfg.color} />
              <span className={`text-xs font-bold uppercase ${cfg.color}`}>Cancelled</span>
            </span>
          ) : (
            <div className={`flex items-center gap-2 rounded-lg px-2.5 py-1 ${cfg.bg}`}>
              <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
              <span className={`text-xs font-bold uppercase ${cfg.color}`}>{cfg.label}</span>
            </div>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="px-4 py-4 space-y-3">
        {/* Payment Status */}
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#858585]">Payment</span>
          <span className={`font-semibold ${paymentCfg.color}`}>{paymentCfg.label}</span>
        </div>

        {/* Items */}
        <div className="flex items-start gap-2">
          <Package size={15} className="mt-0.5 shrink-0 text-[#858585]" />
          <div className="space-y-2">
            {order.items && order.items.map((item, idx) => (
              <div key={item.id} className="flex items-center gap-2">
                <FoodImage item={item} className="h-8 w-8 rounded-md object-cover" />
                <span className="text-sm text-[#B3B3B3]">
                  {item.name} × {item.quantity}
                  {idx < order.items.length - 1 ? "," : ""}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pickup time */}
        <div className="flex items-center gap-2">
          <Clock size={15} className="text-[#858585]" />
          <span className="text-sm text-[#B3B3B3]">
            Pickup: <span className="font-semibold text-white">
              {order.pickup_date ? formatRelativeDate(order.pickup_date) : "Today"} at {order.pickup_time}
            </span>
          </span>
        </div>

        {/* Footer row */}
        <div className="flex items-center justify-between pt-1 border-t border-[#333333]">
          <span className="text-xs text-[#858585]">{formattedDate}</span>
          <span className="text-base font-extrabold text-[#FF7900]">₹{order.total_amount?.toFixed(0) || "0"}</span>
        </div>

        {/* Cancel button */}
        {canCancel && onCancel && (
          <button
            onClick={() => onCancel(order.id)}
            className="mt-2 w-full rounded-lg border border-[#E53935]/30 bg-[#E53935]/10 py-2 text-xs font-semibold text-[#E53935] hover:bg-[#E53935]/20 transition-colors"
          >
            Cancel Order
          </button>
        )}
      </div>

      {/* Progress Tracker */}
      {!order.status.startsWith("COLLECTED") && !order.status.startsWith("CANCELLED") && (
        <div className="border-t border-[#333333] bg-[#1A1A1A] px-4 py-3">
          <div className="flex items-center gap-0">
            {["QUEUED", "PREPARING", "READY"].map((stage, idx) => {
              const stages = ["QUEUED", "PREPARING", "READY"];
              const currentIdx = stages.indexOf(order.status);
              const isDone = idx <= currentIdx;
              return (
                <div key={stage} className="flex flex-1 items-center">
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className={`h-3 w-3 rounded-full border-2 ${
                        isDone
                          ? "border-[#FF7900] bg-[#FF7900]"
                          : "border-[#333333] bg-[#333333]"
                      }`}
                    />
                    <span className={`text-[9px] font-bold uppercase ${isDone ? "text-[#FF9A3C]" : "text-[#333333]"}`}>
                      {stage === "QUEUED" ? "Queued" : stage === "PREPARING" ? "Prep" : "Ready"}
                    </span>
                  </div>
                  {idx < 2 && (
                    <div className={`flex-1 h-0.5 ${idx < currentIdx ? "bg-[#FF7900]" : "bg-[#333333]"}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Cancelled state message */}
      {order.status === "CANCELLED" && (
        <div className="border-t border-[#333333] bg-[#1A1A1A] px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-[#E53935]">
            <AlertTriangle size={14} />
            <span>This order has been cancelled.</span>
          </div>
        </div>
      )}
    </div>
  );
}
