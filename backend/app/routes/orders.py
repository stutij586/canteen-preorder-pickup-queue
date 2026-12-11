import re
from datetime import datetime, timezone
from decimal import Decimal

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from app.extensions import db, socketio
from app.models import MenuItem, Notification, Order, OrderItem, PickupSlot
from app.utils.timestamps import utc_isoformat

orders_bp = Blueprint("orders", __name__, url_prefix="/api")
IDEMPOTENCY_KEY_PATTERN = re.compile(r"^[A-Za-z0-9._:-]{8,64}$")

VALID_TRANSITIONS = {
    "QUEUED": "PREPARING",
    "PREPARING": "READY",
    "READY": "COLLECTED",
}

# Cancellation policy: queued, unpaid orders can be cancelled.
CAN_CANCEL_STATUSES = ["QUEUED"]


# ---------------------------------------------------------------------------
# STUDENT ENDPOINTS
# ---------------------------------------------------------------------------

@orders_bp.post("/orders")
@jwt_required()
def place_order():
    """
    Place a new order for the authenticated student.

    Expected JSON body:
        {
          "pickup_slot_id": int,
          "items": [{"menu_item_id": int, "quantity": int}, ...]
        }

    SQLite's immediate transaction serializes reservations and the guarded
    increment ensures the slot cannot exceed its configured capacity.
    """
    claims = get_jwt()
    if claims.get("role") != "student":
        return jsonify({"error": "Only students can place orders."}), 403

    student_id = int(get_jwt_identity())
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid request body."}), 400

    try:
        pickup_slot_id = int(data.get("pickup_slot_id"))
    except (TypeError, ValueError):
        return jsonify({"error": "A valid pickup_slot_id is required."}), 400
    if pickup_slot_id < 1:
        return jsonify({"error": "A valid pickup_slot_id is required."}), 400

    idempotency_key = request.headers.get("Idempotency-Key", "").strip()
    if not IDEMPOTENCY_KEY_PATTERN.fullmatch(idempotency_key):
        return jsonify({"error": "A valid Idempotency-Key header is required."}), 400

    items_payload = data.get("items", [])

    if not isinstance(items_payload, list) or len(items_payload) == 0:
        return jsonify({"error": "At least one item is required."}), 400

    requested_quantities = {}
    for entry in items_payload:
        if not isinstance(entry, dict):
            return jsonify({"error": "Each cart item must be an object."}), 400
        try:
            menu_item_id = int(entry.get("menu_item_id"))
            quantity = int(entry.get("quantity"))
        except (TypeError, ValueError):
            return jsonify({"error": "Each item requires valid menu_item_id and quantity values."}), 400
        if menu_item_id < 1 or quantity < 1:
            return jsonify({"error": "Quantity must be at least 1."}), 400
        requested_quantities[menu_item_id] = requested_quantities.get(menu_item_id, 0) + quantity

    try:
        db.session.execute(text("BEGIN IMMEDIATE"))

        existing_order = db.session.execute(
            db.select(Order).where(
                Order.student_id == student_id,
                Order.idempotency_key == idempotency_key,
            )
        ).scalar_one_or_none()
        if existing_order:
            existing_quantities = {}
            for item in existing_order.items:
                existing_quantities[item.menu_item_id] = (
                    existing_quantities.get(item.menu_item_id, 0) + item.quantity
                )
            if (
                existing_order.pickup_slot_id != pickup_slot_id
                or existing_quantities != requested_quantities
            ):
                db.session.rollback()
                return jsonify({"error": "Idempotency-Key was already used for a different order."}), 409
            order_data = existing_order.to_dict()
            db.session.rollback()
            return jsonify({"message": "Order already created.", "order": order_data}), 200

        slot = db.session.get(PickupSlot, pickup_slot_id)

        if not slot:
            db.session.rollback()
            return jsonify({"error": "Invalid pickup slot."}), 404

        if not slot.is_active:
            db.session.rollback()
            return jsonify({"error": "This pickup slot is no longer active."}), 400

        if slot.booked_count >= slot.capacity:
            db.session.rollback()
            return jsonify({
                "error": f"Pickup slot {slot.slot_time} is fully booked. Please choose another slot."
            }), 409

        if slot.is_expired:
            db.session.rollback()
            return jsonify({
                "error": "This pickup slot has expired. Please choose a future slot."
            }), 400

        order_items_data = []
        total_amount = Decimal("0.00")
        menu_items = {
            item.id: item
            for item in MenuItem.query.filter(MenuItem.id.in_(requested_quantities)).all()
        }
        for menu_item_id, quantity in requested_quantities.items():
            item = menu_items.get(menu_item_id)
            if not item:
                db.session.rollback()
                return jsonify({"error": f"Menu item #{menu_item_id} not found."}), 404

            if not item.is_available:
                db.session.rollback()
                return jsonify({"error": f"'{item.name}' is currently unavailable."}), 400

            price = Decimal(item.price)
            total_amount += price * quantity
            order_items_data.append({
                "menu_item_id": menu_item_id,
                "quantity": quantity,
                "price": price,
            })

        reservation = db.session.execute(
            db.update(PickupSlot)
            .where(
                PickupSlot.id == slot.id,
                PickupSlot.is_active.is_(True),
                PickupSlot.booked_count < PickupSlot.capacity,
            )
            .values(booked_count=PickupSlot.booked_count + 1)
            .execution_options(synchronize_session=False)
        )
        if reservation.rowcount != 1:
            db.session.rollback()
            return jsonify({"error": "This pickup slot is no longer available."}), 409
        slot.booked_count += 1

        order = Order(
            student_id=student_id,
            pickup_slot_id=slot.id,
            total_amount=total_amount.quantize(Decimal("0.01")),
            status="QUEUED",
            payment_status="PENDING",
            idempotency_key=idempotency_key,
        )
        db.session.add(order)
        db.session.flush()

        # Create order items
        for item_data in order_items_data:
            order_item = OrderItem(
                order_id=order.id,
                menu_item_id=item_data["menu_item_id"],
                quantity=item_data["quantity"],
                price=item_data["price"],
            )
            db.session.add(order_item)

        db.session.commit()

        db.session.refresh(order)
        order_dict = order.to_dict()

        socketio.emit("order_placed", order_dict, to=f"user_{student_id}")

        return jsonify({
            "message": "Order placed successfully! Please complete payment.",
            "order": order_dict,
        }), 201

    except IntegrityError:
        db.session.rollback()
        existing_order = Order.query.filter_by(
            student_id=student_id,
            idempotency_key=idempotency_key,
        ).first()
        if existing_order:
            existing_quantities = {}
            for item in existing_order.items:
                existing_quantities[item.menu_item_id] = (
                    existing_quantities.get(item.menu_item_id, 0) + item.quantity
                )
            if (
                existing_order.pickup_slot_id == pickup_slot_id
                and existing_quantities == requested_quantities
            ):
                return jsonify({
                    "message": "Order already created.",
                    "order": existing_order.to_dict(),
                }), 200
            return jsonify({"error": "Idempotency-Key was already used for a different order."}), 409
        return jsonify({"error": "Order could not be saved because its data conflicts with an existing record."}), 409
    except Exception:
        db.session.rollback()
        current_app.logger.exception("Order placement failed")
        return jsonify({"error": "Order placement failed. Please try again."}), 500


@orders_bp.get("/orders/my")
@jwt_required()
def get_my_orders():
    """Get all orders for the authenticated student, newest first."""
    claims = get_jwt()
    if claims.get("role") != "student":
        return jsonify({"error": "Only students can view their orders."}), 403

    student_id = int(get_jwt_identity())
    orders = (
        Order.query
        .filter_by(student_id=student_id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return jsonify({"orders": [o.to_dict() for o in orders]}), 200


@orders_bp.get("/orders/<int:order_id>")
@jwt_required()
def get_order(order_id):
    """Get a specific order. Students may only see their own; staff sees all."""
    claims = get_jwt()
    role = claims.get("role")
    student_id = int(get_jwt_identity())

    order = Order.query.get_or_404(order_id)

    if role == "student" and order.student_id != student_id:
        return jsonify({"error": "You are not authorized to view this order."}), 403

    return jsonify({"order": order.to_dict()}), 200


@orders_bp.post("/orders/<int:order_id>/cancel")
@jwt_required()
def cancel_order(order_id):
    """Cancel an order if allowed by policy."""
    claims = get_jwt()
    if claims.get("role") != "student":
        return jsonify({"error": "Only students can cancel orders."}), 403

    student_id = int(get_jwt_identity())
    try:
        db.session.execute(text("BEGIN IMMEDIATE"))
        order = db.session.get(Order, order_id)
        if not order:
            db.session.rollback()
            return jsonify({"error": "Order not found."}), 404
        if order.student_id != student_id:
            db.session.rollback()
            return jsonify({"error": "Order not found."}), 404
        if order.status not in CAN_CANCEL_STATUSES:
            db.session.rollback()
            return jsonify({
                "error": f"Cannot cancel order in '{order.status}' status. "
                         "Orders can only be cancelled when QUEUED."
            }), 400
        if order.payment_status == "VERIFIED":
            db.session.rollback()
            return jsonify({
                "error": "Cannot cancel an order with verified payment. No refund has been issued."
            }), 400
        if order.razorpay_order_id:
            expires_at = order.razorpay_order_expires_at
            if not expires_at:
                db.session.rollback()
                return jsonify({"error": "The payment order has no verified expiry; cancellation is blocked."}), 409
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at > datetime.now(timezone.utc):
                db.session.rollback()
                return jsonify({"error": "The payment window is still open; retry cancellation after it expires."}), 409

            from app.routes.payments import RAZORPAY_CONFIGURED, get_razorpay_client

            if not RAZORPAY_CONFIGURED:
                db.session.rollback()
                return jsonify({"error": "Payment status cannot be confirmed; cancellation is blocked."}), 503
            client = get_razorpay_client()
            if not client:
                db.session.rollback()
                return jsonify({"error": "Payment status cannot be confirmed; cancellation is blocked."}), 503
            try:
                gateway_order = client.order.fetch(order.razorpay_order_id)
            except Exception:
                db.session.rollback()
                current_app.logger.exception("Could not confirm expired Razorpay order")
                return jsonify({"error": "Could not confirm the expired payment attempt."}), 502
            gateway_expiry = gateway_order.get("expire_by")
            try:
                is_expired = gateway_expiry is not None and int(gateway_expiry) <= int(
                    datetime.now(timezone.utc).timestamp()
                )
            except (TypeError, ValueError):
                is_expired = False
            if gateway_order.get("status") == "paid" or not is_expired:
                db.session.rollback()
                return jsonify({
                    "error": "Razorpay has not confirmed that this unpaid payment order has expired."
                }), 409

        slot = order.pickup_slot
        if not slot:
            db.session.rollback()
            return jsonify({"error": "The pickup slot for this order no longer exists."}), 409
        release = db.session.execute(
            db.update(PickupSlot)
            .where(PickupSlot.id == slot.id, PickupSlot.booked_count > 0)
            .values(booked_count=PickupSlot.booked_count - 1)
            .execution_options(synchronize_session=False)
        )
        if release.rowcount != 1:
            db.session.rollback()
            return jsonify({"error": "The pickup reservation is inconsistent; cancellation was not applied."}), 409

        order.status = "CANCELLED"
        if order.payment_status == "PENDING":
            order.payment_status = "FAILED"

        db.session.commit()
        order_dict = order.to_dict()
        socketio.emit("order_updated", order_dict, to="kitchen_staff")
        socketio.emit("order_status_update", order_dict, to=f"user_{student_id}")

        return jsonify({
            "message": "Order cancelled successfully.",
            "order": order_dict,
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Order cancellation failed")
        return jsonify({"error": "Cancellation failed. Please try again."}), 500


# ---------------------------------------------------------------------------
# KITCHEN STAFF ENDPOINTS
# ---------------------------------------------------------------------------

@orders_bp.get("/kitchen/orders")
@jwt_required()
def get_kitchen_orders():
    """Get all active orders grouped by status for the kitchen dashboard."""
    claims = get_jwt()
    if claims.get("role") != "staff":
        return jsonify({"error": "Kitchen staff access required."}), 403

    all_orders = (
        Order.query
        .filter(
            Order.status.in_(VALID_TRANSITIONS),
            Order.payment_status == "VERIFIED",
        )
        .order_by(Order.created_at.asc())
        .all()
    )

    grouped = {
        "QUEUED": [],
        "PREPARING": [],
        "READY": [],
    }

    for order in all_orders:
        if order.status in grouped:
            grouped[order.status].append(order.to_dict())

    stats = {
        "total": len(all_orders),
        "queued": len(grouped["QUEUED"]),
        "preparing": len(grouped["PREPARING"]),
        "ready": len(grouped["READY"]),
    }

    return jsonify({"orders": grouped, "stats": stats}), 200


@orders_bp.patch("/kitchen/orders/<int:order_id>/status")
@jwt_required()
def update_order_status(order_id):
    """
    Advance order status along the QUEUED → PREPARING → READY pipeline.
    Only kitchen staff may call this endpoint.
    """
    claims = get_jwt()
    if claims.get("role") != "staff":
        return jsonify({"error": "Kitchen staff access required."}), 403

    data = request.get_json(silent=True)
    if not isinstance(data, dict) or "status" not in data:
        return jsonify({"error": "New status is required in request body."}), 400

    new_status = str(data["status"]).upper()
    try:
        db.session.execute(text("BEGIN IMMEDIATE"))
        order = db.session.get(Order, order_id)
        if not order:
            db.session.rollback()
            return jsonify({"error": "Order not found."}), 404

        current_status = order.status
        allowed_next = VALID_TRANSITIONS.get(current_status)
        if new_status != allowed_next:
            db.session.rollback()
            return jsonify({
                "error": f"Invalid transition: {current_status} → {new_status}. "
                         f"Expected next status: {allowed_next or 'none (order is complete)'}."
            }), 400
        if new_status == "PREPARING" and order.payment_status != "VERIFIED":
            db.session.rollback()
            return jsonify({
                "error": "Cannot start preparing: Payment not verified. "
                         "Order must have VERIFIED payment status."
            }), 400

        order.status = new_status
        order.updated_at = datetime.now(timezone.utc)
        notification = None
        if new_status == "READY":
            notification = Notification(
                user_id=order.student_id,
                order_id=order.id,
                message=f"Your order #{order.id} is ready for pickup at {order.pickup_slot.slot_time}!",
                is_read=False,
            )
            db.session.add(notification)
        db.session.commit()

        order_dict = order.to_dict()
        socketio.emit("order_status_update", order_dict, to=f"user_{order.student_id}")
        socketio.emit("order_updated", order_dict, to="kitchen_staff")
        if notification:
            socketio.emit(
                "notification",
                {
                    "id": notification.id,
                    "order_id": order.id,
                    "message": notification.message,
                    "created_at": utc_isoformat(notification.created_at),
                },
                to=f"user_{order.student_id}",
            )

        return jsonify({
            "message": f"Order #{order_id} status updated to {new_status}.",
            "order": order_dict,
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Order status update failed")
        return jsonify({"error": "Status update failed. Please try again."}), 500