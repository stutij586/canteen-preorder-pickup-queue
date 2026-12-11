from datetime import datetime, timezone
from app.extensions import db
from app.utils.timestamps import utc_isoformat


class MenuItem(db.Model):
    __tablename__ = "menu_items"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(60), nullable=False, index=True)
    price = db.Column(db.Numeric(10, 2), nullable=False)
    image_url = db.Column(db.String(500), nullable=True)
    is_available = db.Column(db.Boolean, nullable=False, default=True, index=True)
    created_at = db.Column(
        db.DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    order_items = db.relationship("OrderItem", back_populates="menu_item")

    __table_args__ = (
        db.CheckConstraint("price >= 0", name="ck_menu_items_price_non_negative"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "category": self.category,
            "price": float(self.price),
            "image_url": self.image_url,
            "is_available": self.is_available,
            "created_at": utc_isoformat(self.created_at) if self.created_at else None,
        }
