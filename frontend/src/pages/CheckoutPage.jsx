import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, Clock, ShoppingBag } from "lucide-react";
import { fetchSlots } from "../services/slotService";
import { placeOrder } from "../services/orderService";
import PickupSlotCard from "../components/student/PickupSlotCard";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";
import FoodImage from "../components/student/FoodImage";

const ORDER_REQUEST_KEY = "nexus_order_request";

function getIdempotencyKey(payload) {
  const fingerprint = JSON.stringify(payload);
  try {
    const saved = JSON.parse(localStorage.getItem(ORDER_REQUEST_KEY) || "null");
    if (saved?.fingerprint === fingerprint && typeof saved.key === "string") {
      return saved.key;
    }
  } catch {
    localStorage.removeItem(ORDER_REQUEST_KEY);
  }

  const key = crypto.randomUUID();
  localStorage.setItem(ORDER_REQUEST_KEY, JSON.stringify({ key, fingerprint }));
  return key;
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");

  // Load cart from localStorage
  const [cart] = useState(() => {
    const stored = localStorage.getItem("nexus_cart");
    if (stored) {
      try {
        return new Map(JSON.parse(stored));
      } catch {
        return new Map();
      }
    }
    return new Map();
  });

  const cartItems = Array.from(cart.values());
  const totalItems = cartItems.reduce((s, e) => s + e.quantity, 0);
  const totalAmount = cartItems.reduce((s, e) => s + e.item.price * e.quantity, 0);

  useEffect(() => {
    if (cartItems.length === 0) {
      navigate("/student/menu");
      return;
    }
    fetchSlots()
      .then((data) => {
        // Filter out expired or full slots
        const availableSlots = (data.slots || []).filter(
          (slot) => slot.is_available && !slot.is_expired
        );
        setSlots(availableSlots);
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load pickup slots.");
        setLoading(false);
      });
  }, []);

  const handlePlaceOrder = async () => {
    if (!selectedSlot) {
      setError("Please select a pickup time slot.");
      return;
    }
    if (cartItems.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    setError("");
    setPlacing(true);

    const payload = {
      pickup_slot_id: selectedSlot.id,
      items: cartItems.map(({ item, quantity }) => ({
        menu_item_id: item.id,
        quantity,
      })),
    };

    try {
      const idempotencyKey = getIdempotencyKey(payload);
      const result = await placeOrder(payload, idempotencyKey);
      localStorage.removeItem("nexus_cart");
      localStorage.removeItem(ORDER_REQUEST_KEY);
      navigate(`/student/payment/${result.order.id}`, {
        state: { order: result.order },
      });
    } catch (err) {
      const message = err.response?.data?.error || "Failed to place order. Please try again.";
      setError(message);
      // If slot was full, reload slots to show updated availability
      if (err.response?.status === 409) {
        fetchSlots()
          .then((data) => {
            const availableSlots = (data.slots || []).filter(
              (slot) => slot.is_available && !slot.is_expired
            );
            setSlots(availableSlots);
          })
          .catch(() => {});
        setSelectedSlot(null);
      }
    } finally {
      setPlacing(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/student/menu")}
          className="rounded-xl border border-[#333333] bg-[#222222] p-2.5 text-[#B3B3B3] hover:border-[#FF7900] hover:text-white transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-extrabold text-white">Checkout</h1>
          <p className="text-sm text-[#B3B3B3]">Review your order and select a pickup time.</p>
        </div>
      </div>

      <ErrorMessage message={error} />

      {/* Order Summary */}
      <div className="rounded-2xl border border-[#333333] bg-[#222222] overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-[#333333] px-5 py-4">
          <ShoppingBag size={18} className="text-[#FF7900]" />
          <h2 className="font-bold text-white">Order Summary</h2>
          <span className="ml-auto rounded-lg bg-[#FF7900]/15 px-2.5 py-1 text-xs font-bold text-[#FF9A3C]">
            {totalItems} item{totalItems !== 1 ? "s" : ""}
          </span>
        </div>
        <ul className="divide-y divide-[#333333]">
          {cartItems.map(({ item, quantity }) => (
            <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#292929]">
                  <FoodImage item={item} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{item.name}</p>
                  <p className="text-xs text-[#858585]">₹{item.price.toFixed(0)} × {quantity}</p>
                </div>
              </div>
              <span className="shrink-0 font-bold text-[#FF9A3C]">
                ₹{(item.price * quantity).toFixed(0)}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-[#333333] bg-[#292929] px-5 py-4">
          <span className="text-sm font-semibold text-[#B3B3B3]">Total Amount</span>
          <span className="text-xl font-extrabold text-[#FF7900]">₹{totalAmount.toFixed(0)}</span>
        </div>
      </div>

      {/* Pickup Slot Selection */}
      <div className="rounded-2xl border border-[#333333] bg-[#222222] overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-[#333333] px-5 py-4">
          <Clock size={18} className="text-[#FF7900]" />
          <h2 className="font-bold text-white">Select Pickup Time</h2>
          <span className="ml-auto text-xs text-[#858585]">Backend-enforced capacity</span>
        </div>
        {slots.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-[#858585]">No available pickup slots.</p>
            <p className="text-xs text-[#333333] mt-1">All slots may be full or expired.</p>
          </div>
        ) : (
          <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {slots.map((slot) => (
              <PickupSlotCard
                key={slot.id}
                slot={slot}
                selected={selectedSlot?.id === slot.id}
                onSelect={setSelectedSlot}
              />
            ))}
          </div>
        )}
        {selectedSlot && (
          <div className="flex items-center gap-2.5 border-t border-[#333333] bg-[#FF7900]/5 px-5 py-3">
            <CheckCircle2 size={16} className="text-[#22C55E]" />
            <span className="text-sm text-white">
              Pickup at <span className="font-bold text-[#FF7900]">{selectedSlot.slot_time}</span>
              {" – "}
              <span className="text-[#22C55E]">{selectedSlot.remaining_capacity} spots remaining</span>
            </span>
          </div>
        )}
      </div>

      {/* Warning if no slot selected */}
      {!selectedSlot && (
        <div className="flex items-start gap-3 rounded-xl border border-[#FF9A3C]/30 bg-[#FF9A3C]/10 p-4">
          <AlertCircle size={18} className="shrink-0 text-[#FF9A3C] mt-0.5" />
          <p className="text-sm text-[#FF9A3C]">
            Please select a pickup time slot above to continue.
          </p>
        </div>
      )}

      {/* Place Order Button */}
      <button
        onClick={handlePlaceOrder}
        disabled={placing || !selectedSlot}
        className="btn-primary w-full py-4 text-base disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
      >
        {placing ? (
          <>
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#101010]/30 border-t-[#101010]" />
            Placing Order...
          </>
        ) : (
          <>
            <ShoppingBag size={18} />
            Place Order · ₹{totalAmount.toFixed(0)}
          </>
        )}
      </button>
    </div>
  );
}