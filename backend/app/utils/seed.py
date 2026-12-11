from datetime import datetime, timedelta, timezone
from flask import current_app
from typing import Optional
from app.extensions import db
from app.models import MenuItem, PickupSlot, User

IST = timezone(timedelta(hours=5, minutes=30))

# Local food images keep menu cards available without a third-party image request.
SAMPLE_MENU_ITEMS = [
    {
        "name": "Crispy Masala Dosa",
        "description": "Golden fermented rice crepe filled with spiced potato masala, served with coconut chutney and hot sambar.",
        "category": "Main Course",
        "price": 75.00,
        "image_url": "/images/food/masala-dosa.svg",
        "is_available": True,
    },
    {
        "name": "Veg Thali Special",
        "description": "Full campus thali with dal, sabzi, rice, two rotis, pickle, and a crisp papad — hearty and filling.",
        "category": "Main Course",
        "price": 95.00,
        "image_url": "/images/food/veg-thali-special.jpg",
        "is_available": True,
    },
    {
        "name": "Paneer Tikka Grilled Sandwich",
        "description": "Char-grilled cottage cheese cubes tossed in tandoori spices with crunchy peppers and mint mayo in toasted sourdough.",
        "category": "Sandwiches",
        "price": 90.00,
        "image_url": "/images/food/paneer-tikka-sandwich.jpg",
        "is_available": True,
    },
    {
        "name": "Classic Veg Club Sandwich",
        "description": "Triple-decker with fresh lettuce, tomato, cucumber, cheddar, and spiced green chutney on whole wheat.",
        "category": "Sandwiches",
        "price": 70.00,
        "image_url": "/images/food/veg-club-sandwich.jpg",
        "is_available": True,
    },
    {
        "name": "Nexus Double Smash Burger",
        "description": "Double crispy herb patty stacked with cheddar, caramelized onions, smoky chipotle sauce, and brioche bun.",
        "category": "Fast Food",
        "price": 120.00,
        "image_url": "/images/food/double-smash-burger.jpg",
        "is_available": True,
    },
    {
        "name": "Cheesy Veg Pizza Slice",
        "description": "Stone-baked base loaded with mozzarella, fresh capsicum, olives, and house tomato sauce.",
        "category": "Fast Food",
        "price": 85.00,
        "image_url": "/images/food/cheesy-veg-pizza.jpg",
        "is_available": True,
    },
    {
        "name": "Peri-Peri Loaded Fries",
        "description": "Crisp golden shoestring fries dusted in fiery peri-peri seasoning with warm jalapeño cheese drizzle.",
        "category": "Snacks",
        "price": 65.00,
        "image_url": "/images/food/peri-peri-fries.jpg",
        "is_available": True,
    },
    {
        "name": "Samosa with Chutneys",
        "description": "Golden-fried potato and peas-stuffed samosas, served with tangy tamarind and mint chutney.",
        "category": "Snacks",
        "price": 30.00,
        "image_url": "/images/food/samosa-chutneys.jpg",
        "is_available": True,
    },
    {
        "name": "Masala Maggi Noodles",
        "description": "Classic two-minute noodles wok-tossed with onion, tomato, and a generous hit of campus-style masala.",
        "category": "Snacks",
        "price": 40.00,
        "image_url": "/images/food/masala-maggi.jpg",
        "is_available": True,
    },
    {
        "name": "Iced Caramel Cold Coffee",
        "description": "Slow-brewed espresso blended over ice with creamy milk and roasted caramel swirl.",
        "category": "Beverages",
        "price": 70.00,
        "image_url": "/images/food/iced-caramel-coffee.jpg",
        "is_available": True,
    },
    {
        "name": "Fresh Mango Lassi",
        "description": "Chilled thick yogurt blended with ripe Alphonso mangoes and a pinch of cardamom.",
        "category": "Beverages",
        "price": 55.00,
        "image_url": "/images/food/mango-lassi.jpg",
        "is_available": True,
    },
    {
        "name": "Fresh Lime Soda",
        "description": "Iced sparkling water with freshly squeezed lime, rock salt, and a pinch of black pepper.",
        "category": "Beverages",
        "price": 35.00,
        "image_url": "/images/food/fresh-lime-soda.jpg",
        "is_available": True,
    },
]

LEGACY_MENU_IMAGE_URLS = {
    "Crispy Masala Dosa": "https://images.unsplash.com/photo-1589301760574-d1b9895448dd?w=600&q=80",
    "Veg Thali Special": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&q=80",
    "Paneer Tikka Grilled Sandwich": "https://images.unsplash.com/photo-1521390188846-e2a3a97453a0?w=600&q=80",
    "Classic Veg Club Sandwich": "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600&q=80",
    "Nexus Double Smash Burger": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80",
    "Cheesy Veg Pizza Slice": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80",
    "Peri-Peri Loaded Fries": "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&q=80",
    "Samosa with Chutneys": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&q=80",
    "Masala Maggi Noodles": "https://images.unsplash.com/photo-1555126634-323283e090fa?w=600&q=80",
    "Iced Caramel Cold Coffee": "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600&q=80",
    "Fresh Mango Lassi": "https://images.unsplash.com/photo-1626200419199-391ae4be7a41?w=600&q=80",
    "Fresh Lime Soda": "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&q=80",
}

LEGACY_MENU_IMAGE_URL_ALIASES = {
    ("Crispy Masala Dosa", "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600&q=80"),
    ("Paneer Tikka Grilled Sandwich", "https://images.unsplash.com/photo-1539252554453-80ab65ce3586?w=600&q=80"),
    ("Fresh Lime Soda", "https://images.unsplash.com/photo-1437418747212-8d9709afab22?w=600&q=80"),
}

# Pickup slot configuration
SLOT_CONFIG = [
    ("12:00 PM", 10),
    ("12:15 PM", 10),
    ("12:30 PM", 10),
    ("12:45 PM", 10),
    ("01:00 PM", 10),
]


def generate_pickup_slots() -> list:
    """Generate pickup slots for the next 7 days with date."""
    slots = []
    today = datetime.now(IST).date()

    for day_offset in range(7):
        slot_date = today + timedelta(days=day_offset)
        for slot_time, capacity in SLOT_CONFIG:
            slots.append({
                "slot_date": slot_date,
                "slot_time": slot_time,
                "capacity": capacity,
                "booked_count": 0,
                "is_active": True,
            })

    return slots


def seed_database() -> None:
    """Seed demo accounts, realistic menu items, and pickup slots idempotently."""
    student_email = current_app.config["DEMO_STUDENT_EMAIL"].strip().lower()
    student_password = _configured_demo_password("DEMO_STUDENT_PASSWORD")
    staff_email = current_app.config["DEMO_STAFF_EMAIL"].strip().lower()
    staff_password = _configured_demo_password("DEMO_STAFF_PASSWORD")

    if student_password and not User.query.filter_by(email=student_email).first():
        student = User(name="Aarav Sharma", email=student_email, role="student")
        student.set_password(student_password)
        db.session.add(student)

    if staff_password and not User.query.filter_by(email=staff_email).first():
        staff = User(name="Chef Vikram (Kitchen Staff)", email=staff_email, role="staff")
        staff.set_password(staff_password)
        db.session.add(staff)

    if MenuItem.query.count() == 0:
        for item_data in SAMPLE_MENU_ITEMS:
            db.session.add(MenuItem(**item_data))
    else:
        for item_data in SAMPLE_MENU_ITEMS:
            menu_item = MenuItem.query.filter_by(name=item_data["name"]).first()
            if menu_item and (
                menu_item.image_url is None
                or menu_item.image_url == LEGACY_MENU_IMAGE_URLS[item_data["name"]]
                or (item_data["name"], menu_item.image_url) in LEGACY_MENU_IMAGE_URL_ALIASES
            ):
                menu_item.image_url = item_data["image_url"]

    existing_slots = {
        (slot.slot_date, slot.slot_time)
        for slot in PickupSlot.query.with_entities(
            PickupSlot.slot_date,
            PickupSlot.slot_time,
        ).all()
    }
    for slot_data in generate_pickup_slots():
        slot_key = (slot_data["slot_date"], slot_data["slot_time"])
        if slot_key not in existing_slots:
            db.session.add(PickupSlot(**slot_data))
            existing_slots.add(slot_key)

    db.session.commit()


def _configured_demo_password(config_key: str) -> Optional[str]:
    password = current_app.config.get(config_key)
    placeholder_markers = ("replace-with", "change-me", "placeholder", "your-", "<")
    if (
        not isinstance(password, str)
        or not password.strip()
        or any(marker in password.lower() for marker in placeholder_markers)
    ):
        current_app.logger.info(
            "Skipping demo account seeding because %s is unset or a placeholder.",
            config_key,
        )
        return None
    return password
