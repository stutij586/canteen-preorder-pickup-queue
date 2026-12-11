import { Plus, ShoppingCart } from "lucide-react";
import FoodImage from "./FoodImage";

/**
 * Displays a single menu item card with Add to Cart functionality.
 * Props:
 *   item       – menu item object from API
 *   cartItem   – matching cart entry (or undefined)
 *   onAdd      – fn(item) add one to cart
 *   onRemove   – fn(item) remove one from cart
 */
export default function FoodCard({ item, cartItem, onAdd, onRemove }) {
  const inCart = cartItem && cartItem.quantity > 0;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-[#333333] bg-[#222222] transition-all duration-200 hover:-translate-y-1 hover:border-[#FF7900]/60 hover:shadow-orange-glow">
      {/* Food Image */}
      <div className="relative h-44 overflow-hidden bg-[#292929]">
        <FoodImage
          item={item}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Category badge */}
        <span className="absolute left-3 top-3 rounded-lg bg-[#101010]/85 px-2.5 py-1 text-xs font-semibold text-[#FF9A3C] backdrop-blur-sm">
          {item.category}
        </span>

        {/* Unavailable overlay */}
        {!item.is_available && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#101010]/75 backdrop-blur-sm">
            <span className="rounded-xl bg-[#E53935]/90 px-3 py-1.5 text-xs font-bold uppercase text-white">
              Unavailable
            </span>
          </div>
        )}

        {/* Cart quantity badge */}
        {inCart && (
          <div className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#FF7900] text-xs font-extrabold text-[#101010] shadow-md">
            {cartItem.quantity}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-bold leading-tight text-white">{item.name}</h3>
          <span className="shrink-0 text-base font-extrabold text-[#FF7900]">
            ₹{item.price.toFixed(0)}
          </span>
        </div>
        <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#B3B3B3] line-clamp-2">
          {item.description}
        </p>

        {/* Cart Controls */}
        <div className="mt-4">
          {!item.is_available ? (
            <button
              disabled
              className="w-full cursor-not-allowed rounded-xl border border-[#333333] py-2 text-xs font-semibold text-[#858585]"
            >
              Out of Stock
            </button>
          ) : inCart ? (
            <div className="flex items-center justify-between rounded-xl border border-[#FF7900]/50 bg-[#FF7900]/10">
              <button
                onClick={() => onRemove(item)}
                className="flex h-9 w-9 items-center justify-center rounded-l-xl text-xl font-bold text-[#FF7900] hover:bg-[#FF7900]/20 transition-colors"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="text-sm font-extrabold text-[#FF9A3C]">
                {cartItem.quantity}
              </span>
              <button
                onClick={() => onAdd(item)}
                className="flex h-9 w-9 items-center justify-center rounded-r-xl text-xl font-bold text-[#FF7900] hover:bg-[#FF7900]/20 transition-colors"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          ) : (
            <button
              onClick={() => onAdd(item)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF7900] py-2 text-xs font-bold text-[#101010] transition-all hover:bg-[#FF9A3C] hover:shadow-orange-glow active:scale-95"
            >
              <Plus size={15} />
              Add to Cart
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
