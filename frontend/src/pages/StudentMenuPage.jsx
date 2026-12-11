import { useEffect, useState } from "react";
import { ShoppingCart, UtensilsCrossed } from "lucide-react";
import { fetchMenu } from "../services/menuService";
import FoodCard from "../components/student/FoodCard";
import CartPanel from "../components/student/CartPanel";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";
import { useNavigate } from "react-router-dom";

/**
 * Student Menu Page – Browse food items and add to cart.
 * Cart state is managed here and passed to CartPanel.
 */
export default function StudentMenuPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Cart: Map<menu_item_id, {item, quantity}>
  const [cart, setCart] = useState(() => {
    const stored = localStorage.getItem("nexus_cart");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        return new Map(parsed);
      } catch {
        return new Map();
      }
    }
    return new Map();
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");

  useEffect(() => {
    fetchMenu()
      .then((data) => {
        setItems(data.items || []);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.error || "Failed to load menu.");
        setLoading(false);
      });
  }, []);

  // Persist cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("nexus_cart", JSON.stringify(Array.from(cart.entries())));
  }, [cart]);

  const categories = ["All", ...new Set(items.map((i) => i.category))];
  const filtered = selectedCategory === "All"
    ? items
    : items.filter((i) => i.category === selectedCategory);

  const totalCartItems = Array.from(cart.values()).reduce((s, e) => s + e.quantity, 0);

  const handleAddToCart = (item) => {
    setCart((prev) => {
      const newCart = new Map(prev);
      const existing = newCart.get(item.id);
      if (existing) {
        newCart.set(item.id, { item, quantity: existing.quantity + 1 });
      } else {
        newCart.set(item.id, { item, quantity: 1 });
      }
      return newCart;
    });
  };

  const handleRemoveFromCart = (item) => {
    setCart((prev) => {
      const newCart = new Map(prev);
      const existing = newCart.get(item.id);
      if (!existing) return newCart;
      if (existing.quantity > 1) {
        newCart.set(item.id, { item, quantity: existing.quantity - 1 });
      } else {
        newCart.delete(item.id);
      }
      return newCart;
    });
  };

  const handleClearCart = () => {
    if (window.confirm("Remove all items from your cart?")) {
      setCart(new Map());
    }
  };

  const handleCheckout = () => {
    setCartOpen(false);
    navigate("/student/checkout");
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Canteen Menu</h1>
          <p className="text-sm text-[#B3B3B3]">Browse available food items and build your order.</p>
        </div>
        <button
          onClick={() => setCartOpen(true)}
          className="relative btn-primary self-start px-5 py-3"
        >
          <ShoppingCart size={18} />
          View Cart
          {totalCartItems > 0 && (
            <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#E53935] text-xs font-extrabold text-white shadow-md">
              {totalCartItems}
            </span>
          )}
        </button>
      </div>

      <ErrorMessage message={error} />

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              cat === selectedCategory
                ? "bg-[#FF7900] text-[#101010] shadow-orange-glow"
                : "border border-[#333333] bg-[#222222] text-[#B3B3B3] hover:border-[#FF7900] hover:text-white"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Menu Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#333333] bg-[#181818] p-12 text-center">
          <UtensilsCrossed size={48} className="mx-auto text-[#333333]" />
          <p className="mt-3 text-sm text-[#858585]">No items found in this category.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <FoodCard
              key={item.id}
              item={item}
              cartItem={cart.get(item.id)}
              onAdd={handleAddToCart}
              onRemove={handleRemoveFromCart}
            />
          ))}
        </div>
      )}

      {/* Cart Panel (Slide-out) */}
      <CartPanel
        cart={cart}
        onAdd={handleAddToCart}
        onRemove={handleRemoveFromCart}
        onClear={handleClearCart}
        onCheckout={handleCheckout}
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
      />
    </div>
  );
}
