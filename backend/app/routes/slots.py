from flask import Blueprint, current_app, jsonify
from flask_jwt_extended import jwt_required
from app.models import PickupSlot

slots_bp = Blueprint("slots", __name__, url_prefix="/api/slots")


def _available_slots():
    slots = PickupSlot.query.filter_by(is_active=True).all()
    return sorted(
        (slot for slot in slots if not slot.is_expired),
        key=lambda slot: (slot.slot_date, PickupSlot._parse_time(slot.slot_time)),
    )


@slots_bp.get("")
@jwt_required()
def get_slots():
    """Get all active pickup slots with availability, ordered by date then time."""
    try:
        slots = _available_slots()
        return jsonify({"slots": [slot.to_dict() for slot in slots]}), 200
    except Exception:
        current_app.logger.exception("Failed to retrieve pickup slots")
        return jsonify({"error": "Failed to retrieve pickup slots."}), 500


@slots_bp.get("/availability")
@jwt_required()
def get_availability():
    """Get real-time slot availability summary."""
    try:
        slots = _available_slots()
        availability = []
        for slot in slots:
            availability.append({
                "id": slot.id,
                "slot_date": slot.slot_date.isoformat(),
                "slot_time": slot.slot_time,
                "remaining_capacity": slot.remaining_capacity,
                "is_available": slot.booked_count < slot.capacity,
                "is_expired": False,
            })
        return jsonify({"availability": availability}), 200
    except Exception:
        current_app.logger.exception("Failed to retrieve pickup slot availability")
        return jsonify({"error": "Failed to retrieve pickup slot availability."}), 500
