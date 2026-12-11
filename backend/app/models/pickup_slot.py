from datetime import datetime, time, timezone, timedelta
from app.extensions import db


IST = timezone(timedelta(hours=5, minutes=30))


class PickupSlot(db.Model):
    __tablename__ = "pickup_slots"

    id = db.Column(db.Integer, primary_key=True)
    slot_date = db.Column(
        db.Date,
        nullable=False,
        default=lambda: datetime.now(IST).date(),
        index=True,
    )
    slot_time = db.Column(db.String(40), nullable=False)
    capacity = db.Column(db.Integer, nullable=False)
    booked_count = db.Column(db.Integer, nullable=False, default=0)
    is_active = db.Column(db.Boolean, nullable=False, default=True, index=True)

    orders = db.relationship("Order", back_populates="pickup_slot")

    __table_args__ = (
        db.UniqueConstraint("slot_date", "slot_time", name="uq_pickup_slots_date_time"),
        db.CheckConstraint("capacity > 0", name="ck_pickup_slots_capacity_positive"),
        db.CheckConstraint("booked_count >= 0", name="ck_pickup_slots_booked_non_negative"),
        db.CheckConstraint("booked_count <= capacity", name="ck_pickup_slots_not_overbooked"),
    )

    @property
    def remaining_capacity(self) -> int:
        return max(0, self.capacity - self.booked_count)

    @property
    def is_expired(self) -> bool:
        """Check if the slot is in the past (IST timezone)."""
        now_ist = datetime.now(IST)
        slot_datetime = datetime.combine(self.slot_date, self._parse_time(self.slot_time))
        slot_datetime = slot_datetime.replace(tzinfo=IST)
        return slot_datetime < now_ist

    @staticmethod
    def _parse_time(time_str: str) -> time:
        """Parse time string like '12:00 PM' to time object."""
        normalized = time_str.strip().upper()
        for time_format in ("%I:%M %p", "%H:%M"):
            try:
                return datetime.strptime(normalized, time_format).time()
            except ValueError:
                continue
        raise ValueError(f"Invalid pickup slot time: {time_str!r}")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "slot_date": self.slot_date.isoformat() if self.slot_date else None,
            "slot_time": self.slot_time,
            "capacity": self.capacity,
            "booked_count": self.booked_count,
            "remaining_capacity": self.remaining_capacity,
            "is_active": self.is_active,
            "is_available": self.is_active and self.booked_count < self.capacity and not self.is_expired,
            "is_expired": self.is_expired,
        }
