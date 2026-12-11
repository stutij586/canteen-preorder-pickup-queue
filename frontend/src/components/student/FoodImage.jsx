import { useEffect, useState } from "react";

const LOCAL_IMAGES = {
  "Crispy Masala Dosa": "/images/food/masala-dosa.svg",
  "Veg Thali Special": "/images/food/veg-thali-special.jpg",
  "Paneer Tikka Grilled Sandwich": "/images/food/paneer-tikka-sandwich.jpg",
  "Classic Veg Club Sandwich": "/images/food/veg-club-sandwich.jpg",
  "Nexus Double Smash Burger": "/images/food/double-smash-burger.jpg",
  "Cheesy Veg Pizza Slice": "/images/food/cheesy-veg-pizza.jpg",
  "Peri-Peri Loaded Fries": "/images/food/peri-peri-fries.jpg",
  "Samosa with Chutneys": "/images/food/samosa-chutneys.jpg",
  "Masala Maggi Noodles": "/images/food/masala-maggi.jpg",
  "Iced Caramel Cold Coffee": "/images/food/iced-caramel-coffee.jpg",
  "Fresh Mango Lassi": "/images/food/mango-lassi.jpg",
  "Fresh Lime Soda": "/images/food/fresh-lime-soda.jpg",
};

const FALLBACK_IMAGE = "/images/food/food-fallback.svg";

export default function FoodImage({ item, className = "", loading = "lazy" }) {
  const imageUrl = LOCAL_IMAGES[item?.name]
    || (item?.image_url?.startsWith("/images/") ? item.image_url : FALLBACK_IMAGE);
  const [source, setSource] = useState(imageUrl);

  useEffect(() => {
    setSource(imageUrl);
  }, [imageUrl]);

  return (
    <img
      src={source}
      alt={item?.name || "Canteen food"}
      className={className}
      loading={loading}
      decoding="async"
      onError={() => {
        if (source !== FALLBACK_IMAGE) setSource(FALLBACK_IMAGE);
      }}
    />
  );
}
