import { CheckCircle2, Clock, Users, Calendar } from "lucide-react";
import { formatRelativeDate } from "../../utils/timezone";

/**
 * Displays a single pickup slot card for time selection during checkout.
 * Props:
 *   slot       – slot object from API
 *   selected   – boolean
 *   onSelect   – fn(slot)
 */
export default function PickupSlotCard({ slot, selected, onSelect }) {
  const available = slot.is_available && slot.remaining_capacity > 0 && !slot.is_expired;
  const fillPercent = (slot.booked_count / slot.capacity) * 100;

  return (
    <button
      type="button"
      onClick={() => available && onSelect(slot)}
      disabled={!available}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border p-4 text-left transition-all ${
        selected
          ? "border-[#FF7900] bg-[#FF7900]/10 shadow-orange-glow"
          : available
          ? "border-[#333333] bg-[#222222] hover:border-[#FF7900]/50 hover:-translate-y-1"
          : "border-[#333333] bg-[#181818] cursor-not-allowed opacity-50"
      }`}
    >
      {/* Selected indicator */}
      {selected && (
        <div className="absolute right-3 top-3 rounded-full bg-[#FF7900] p-1">
          <CheckCircle2 size={16} className="text-[#101010]" />
        </div>
      )}

      {/* Date */}
      {slot.slot_date && (
        <div className="flex items-center gap-1.5 mb-1">
          <Calendar size={14} className={selected ? "text-[#FF7900]" : "text-[#858585]"} />
          <span className={`text-xs font-medium ${selected ? "text-[#FF9A3C]" : "text-[#858585]"}`}>
            {formatRelativeDate(slot.slot_date)}
          </span>
        </div>
      )}

      {/* Time */}
      <div className="flex items-center gap-2 mb-3">
        <Clock size={18} className={selected ? "text-[#FF7900]" : available ? "text-[#B3B3B3]" : "text-[#333333]"} />
        <span className={`text-lg font-bold ${selected ? "text-[#FF7900]" : "text-white"}`}>
          {slot.slot_time}
        </span>
      </div>

      {/* Capacity bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 text-[#B3B3B3]">
            <Users size={14} />
            Capacity
          </span>
          <span className={available ? "font-semibold text-[#22C55E]" : "font-semibold text-[#E53935]"}>
            {slot.remaining_capacity} / {slot.capacity} available
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 overflow-hidden rounded-full bg-[#333333]">
          <div
            className={`h-full transition-all ${
              fillPercent < 50
                ? "bg-[#22C55E]"
                : fillPercent < 80
                ? "bg-[#FF9A3C]"
                : "bg-[#E53935]"
            }`}
            style={{ width: `${fillPercent}%` }}
          />
        </div>
      </div>

      {/* Availability status */}
      <div className="mt-3">
        {slot.is_expired ? (
          <span className="inline-flex items-center rounded-lg bg-[#333333]/50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#858585]">
            Expired
          </span>
        ) : !available ? (
          <span className="inline-flex items-center rounded-lg bg-[#E53935]/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#E53935]">
            Fully Booked
          </span>
        ) : slot.remaining_capacity <= 2 ? (
          <span className="inline-flex items-center rounded-lg bg-[#FF9A3C]/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#FF9A3C]">
            Filling Fast
          </span>
        ) : (
          <span className="inline-flex items-center rounded-lg bg-[#22C55E]/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#22C55E]">
            Available
          </span>
        )}
      </div>
    </button>
  );
}
