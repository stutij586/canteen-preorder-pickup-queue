from datetime import datetime, timezone
from app.extensions import db
from app.utils.timestamps import utc_isoformat

PAYMENT_STATUSES = ("PENDING", "VERIFIED", "FAILED", "REFUNDED")
ORDER_STATUSES = ("QUEUED", "PREPARING", "READY", "COLLECTED", "CANCELLED")


class Order(db.Model):
    __tablename__ = "orders"

    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    pickup_slot_id = db.Column(
        db.Integer, db.ForeignKey("pickup_slots.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    total_amount = db.Column(db.Numeric(10, 2), nullable=False)
    status = db.Column(db.String(20), nullable=False, default="QUEUED", index=True)
    payment_status = db.Column(db.String(20), nullable=False, default="PENDING", index=True)
    razorpay_order_id = db.Column(db.String(100), nullable=True)
    razorpay_payment_id = db.Column(db.String(100), nullable=True)
    razorpay_signature = db.Column(db.String(200), nullable=True)
    idempotency_key = db.Column(db.String(64), nullable=True)
    razorpay_order_expires_at = db.Column(db.DateTime(timezone=True), nullable=True)
    created_at = db.Column(
        db.DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at = db.Column(
        db.DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    student = db.relationship("User", back_populates="orders")
    pickup_slot = db.relationship("PickupSlot", back_populates="orders")
    items = db.relationship(
        "OrderItem",
        back_populates="order",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    notifications = db.relationship(
        "Notification",
        back_populates="order",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        db.CheckConstraint("total_amount >= 0", name="ck_orders_total_non_negative"),
        db.UniqueConstraint(
            "student_id",
            "idempotency_key",
            name="uq_orders_student_id_idempotency_key",
        ),
        db.CheckConstraint(
            "status IN ('QUEUED', 'PREPARING', 'READY', 'COLLECTED', 'CANCELLED')",
            name="ck_orders_valid_status",
        ),
        db.CheckConstraint(
            "payment_status IN ('PENDING', 'VERIFIED', 'FAILED', 'REFUNDED')",
            name="ck_orders_valid_payment_status",
        ),
    )

    def to_dict(self) -> dict:
        expiry = self.razorpay_order_expires_at
        if expiry and expiry.tzinfo is None:
            expiry = expiry.replace(tzinfo=timezone.utc)
        return {
            "id": self.id,
            "student_id": self.student_id,
            "student_name": self.student.name if self.student else None,
            "pickup_slot_id": self.pickup_slot_id,
            "pickup_date": self.pickup_slot.slot_date.isoformat() if self.pickup_slot and self.pickup_slot.slot_date else None,
            "pickup_time": self.pickup_slot.slot_time if self.pickup_slot else None,
            "total_amount": float(self.total_amount),
            "status": self.status,
            "payment_status": self.payment_status,
            "razorpay_order_id": self.razorpay_order_id,
            "payment_attempt_open": bool(
                self.razorpay_order_id
                and expiry
                and expiry > datetime.now(timezone.utc)
            ),
            "items": [item.to_dict() for item in self.items],
            "created_at": utc_isoformat(self.created_at) if self.created_at else None,
            "updated_at": utc_isoformat(self.updated_at) if self.updated_at else None,
        }


class OrderItem(db.Model):
    __tablename__ = "order_items"

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(
        db.Integer, db.ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    menu_item_id = db.Column(
        db.Integer, db.ForeignKey("menu_items.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    quantity = db.Column(db.Integer, nullable=False)
    price = db.Column(db.Numeric(10, 2), nullable=False)

    order = db.relationship("Order", back_populates="items")
    menu_item = db.relationship("MenuItem", back_populates="order_items")

    __table_args__ = (
        db.CheckConstraint("quantity > 0", name="ck_order_items_quantity_positive"),
        db.CheckConstraint("price >= 0", name="ck_order_items_price_non_negative"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "order_id": self.order_id,
            "menu_item_id": self.menu_item_id,
            "name": self.menu_item.name if self.menu_item else None,
            "image_url": self.menu_item.image_url if self.menu_item else None,
            "quantity": self.quantity,
            "price": float(self.price),
            "subtotal": round(float(self.price) * self.quantity, 2),
        }
