import { ShoppingCart, Trash2, X } from "lucide-react";
import FoodImage from "./FoodImage";

/**
 * Slide-out cart panel.
 * Props:
 *   cart       – Map<id, {item, quantity}>
 *   onAdd      – fn(item)
 *   onRemove   – fn(item)
 *   onClear    – fn()
 *   onCheckout – fn()
 *   isOpen     – boolean
 *   onClose    – fn()
 */
export default function CartPanel({ cart, onAdd, onRemove, onClear, onCheckout, isOpen, onClose }) {
  const cartItems = Array.from(cart.values());
  const totalItems = cartItems.reduce((s, e) => s + e.quantity, 0);
  const subtotal = cartItems.reduce((s, e) => s + e.item.price * e.quantity, 0);

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      {/* Panel */}
      <div
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-[#333333] bg-[#181818] shadow-2xl transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#333333] px-5 py-4">
          <div className="flex items-center gap-3">
            <ShoppingCart size={20} className="text-[#FF7900]" />
            <h2 className="text-lg font-bold text-white">Your Cart</h2>
            {totalItems > 0 && (
              <span className="rounded-full bg-[#FF7900] px-2.5 py-0.5 text-xs font-extrabold text-[#101010]">
                {totalItems}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#B3B3B3] hover:bg-[#222222] hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cartItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <ShoppingCart size={48} className="text-[#333333]" />
              <p className="text-sm text-[#858585]">Your cart is empty.</p>
              <p className="text-xs text-[#333333]">Browse the menu and add items to get started.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {cartItems.map(({ item, quantity }) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-[#333333] bg-[#222222] p-3"
                >
                  {/* Thumbnail */}
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#292929]">
                    <FoodImage item={item} className="h-full w-full object-cover" />
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{item.name}</p>
                    <p className="text-xs text-[#858585]">₹{item.price.toFixed(0)} each</p>
                  </div>

                  {/* Quantity controls */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onRemove(item)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#333333] bg-[#292929] text-sm font-bold text-[#FF7900] hover:border-[#FF7900] transition-colors"
                    >
                      −
                    </button>
                    <span className="w-6 text-center text-sm font-bold text-white">{quantity}</span>
                    <button
                      onClick={() => onAdd(item)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#333333] bg-[#292929] text-sm font-bold text-[#FF7900] hover:border-[#FF7900] transition-colors"
                    >
                      +
                    </button>
                  </div>

                  {/* Line total */}
                  <span className="w-14 shrink-0 text-right text-sm font-bold text-[#FF9A3C]">
                    ₹{(item.price * quantity).toFixed(0)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {cartItems.length > 0 && (
          <div className="border-t border-[#333333] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#B3B3B3]">Subtotal ({totalItems} items)</span>
              <span className="text-lg font-extrabold text-[#FF7900]">₹{subtotal.toFixed(0)}</span>
            </div>
            <button
              onClick={onCheckout}
              className="btn-primary w-full py-3.5 text-sm"
            >
              Proceed to Checkout
            </button>
            <button
              onClick={onClear}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#333333] py-2.5 text-xs font-semibold text-[#858585] hover:border-[#E53935] hover:text-[#E53935] transition-colors"
            >
              <Trash2 size={14} />
              Clear Cart
            </button>
          </div>
        )}
      </div>
    </>
  );
}
