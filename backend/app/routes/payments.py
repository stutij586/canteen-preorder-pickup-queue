import os
import time
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required
from sqlalchemy import update

from app.extensions import db, socketio
from app.models import Order

payments_bp = Blueprint("payments", __name__, url_prefix="/api")

RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "").strip()
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "").strip()
RAZORPAY_CONFIGURED = (
    RAZORPAY_KEY_ID.startswith("rzp_test_")
    and len(RAZORPAY_KEY_ID) > len("rzp_test_")
    and bool(RAZORPAY_KEY_SECRET)
    and "your_key_secret_here" not in RAZORPAY_KEY_SECRET.lower()
)
PAYMENT_ORDER_TTL_SECONDS = 15 * 60


def get_razorpay_client():
    """Return a Razorpay client only when valid test-mode credentials are configured."""
    if not RAZORPAY_CONFIGURED:
        return None
    try:
        import razorpay
    except ImportError:
        current_app.logger.exception("Razorpay SDK is unavailable")
        return None
    return razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))


def _owner_order_or_404(order_id: int, student_id: int):
    order = db.session.get(Order, order_id)
    if not order or order.student_id != student_id:
        return jsonify({"error": "Order not found."}), 404
    return order


def _is_error_response(value) -> bool:
    return isinstance(value, tuple)


def _minor_units(amount) -> int:
    return int((Decimal(amount) * 100).quantize(Decimal("1")))


@payments_bp.get("/payment/config")
@jwt_required()
def get_payment_config():
    """Return the public Razorpay test key and whether checkout is configured."""
    if get_jwt().get("role") != "student":
        return jsonify({"error": "Only students can access payment config."}), 403

    return jsonify({
        "razorpay_key_id": RAZORPAY_KEY_ID if RAZORPAY_CONFIGURED else "",
        "configured": RAZORPAY_CONFIGURED,
    }), 200


@payments_bp.post("/orders/<int:order_id>/payment")
@jwt_required()
def create_payment_order(order_id):
    """Create or reuse the Razorpay order for a student's unpaid canteen order."""
    if get_jwt().get("role") != "student":
        return jsonify({"error": "Only students can create payments."}), 403
    student_id = int(get_jwt_identity())
    order = _owner_order_or_404(order_id, student_id)
    if _is_error_response(order):
        return order
    if not RAZORPAY_CONFIGURED:
        return jsonify({"error": "Razorpay test credentials are not configured."}), 503
    if order.status != "QUEUED":
        return jsonify({"error": "Payment is only available for queued orders."}), 409
    if order.payment_status == "VERIFIED":
        return jsonify({"error": "This order already has a verified payment."}), 409

    client = get_razorpay_client()
    if not client:
        return jsonify({"error": "Razorpay payment service is unavailable."}), 503

    now = datetime.now(timezone.utc)
    amount = _minor_units(order.total_amount)
    if order.razorpay_order_id and order.razorpay_order_expires_at:
        expires_at = order.razorpay_order_expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at > now:
            if order.payment_status == "FAILED":
                order.payment_status = "PENDING"
                db.session.commit()
            return jsonify({
                "id": order.razorpay_order_id,
                "amount": amount,
                "currency": "INR",
            }), 200
        try:
            existing_gateway_order = client.order.fetch(order.razorpay_order_id)
        except Exception:
            current_app.logger.exception("Could not check expired Razorpay order")
            return jsonify({"error": "Could not confirm the previous payment attempt."}), 502
        if existing_gateway_order.get("status") == "paid":
            return jsonify({
                "error": "The previous payment was captured. Verify its payment status before retrying."
            }), 409

    try:
        expires_at = now + timedelta(seconds=PAYMENT_ORDER_TTL_SECONDS)
        razorpay_order = client.order.create({
            "amount": amount,
            "currency": "INR",
            "receipt": f"canteen_{order.id}_{int(time.time())}",
            "expire_by": int(expires_at.timestamp()),
            "notes": {
                "order_id": str(order.id),
                "student_id": str(student_id),
            },
        })
        if (
            not isinstance(razorpay_order, dict)
            or not razorpay_order.get("id")
            or int(razorpay_order.get("amount", -1)) != amount
            or razorpay_order.get("currency") != "INR"
        ):
            current_app.logger.error("Razorpay returned an incomplete order response")
            return jsonify({"error": "Razorpay returned an invalid order response."}), 502

        order.razorpay_order_id = razorpay_order["id"]
        order.razorpay_order_expires_at = expires_at
        order.payment_status = "PENDING"
        db.session.commit()
        return jsonify({
            "id": razorpay_order["id"],
            "amount": amount,
            "currency": "INR",
        }), 201
    except Exception:
        db.session.rollback()
        current_app.logger.exception("Razorpay order creation failed")
        return jsonify({"error": "Could not create a Razorpay order."}), 502


@payments_bp.post("/orders/<int:order_id>/payment/verify")
@jwt_required()
def verify_payment(order_id):
    """Verify the checkout signature and confirm the captured payment with Razorpay."""
    if get_jwt().get("role") != "student":
        return jsonify({"error": "Only students can verify payments."}), 403
    student_id = int(get_jwt_identity())
    order = _owner_order_or_404(order_id, student_id)
    if _is_error_response(order):
        return order

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Invalid request body."}), 400
    payment_id = data.get("razorpay_payment_id")
    signature = data.get("razorpay_signature")
    if (
        not isinstance(payment_id, str)
        or not payment_id
        or len(payment_id) > 100
        or not isinstance(signature, str)
        or not signature
        or len(signature) > 200
    ):
        return jsonify({"error": "A valid Razorpay payment ID and signature are required."}), 400

    if not RAZORPAY_CONFIGURED:
        return jsonify({"error": "Razorpay verification is unavailable without test credentials."}), 503
    if order.payment_status == "VERIFIED":
        if order.razorpay_payment_id == payment_id and order.razorpay_signature == signature:
            return jsonify({
                "message": "Payment was already verified.",
                "order": order.to_dict(),
            }), 200
        return jsonify({"error": "A different payment is already verified for this order."}), 409
    if order.status != "QUEUED" or order.payment_status not in ("PENDING", "FAILED"):
        return jsonify({"error": "This order is not awaiting payment."}), 409
    if not order.razorpay_order_id:
        return jsonify({"error": "No Razorpay order exists for this canteen order."}), 409

    client = get_razorpay_client()
    if not client:
        return jsonify({"error": "Razorpay payment service is unavailable."}), 503

    try:
        client.utility.verify_payment_signature({
            "razorpay_order_id": order.razorpay_order_id,
            "razorpay_payment_id": payment_id,
            "razorpay_signature": signature,
        })
    except Exception:
        current_app.logger.warning("Razorpay signature verification failed for order %s", order.id)
        return jsonify({"error": "Payment verification failed: invalid Razorpay signature."}), 400

    try:
        payment = client.payment.fetch(payment_id)
    except Exception:
        current_app.logger.exception("Could not confirm Razorpay payment status")
        return jsonify({"error": "Could not confirm payment status with Razorpay."}), 502

    expected_amount = _minor_units(order.total_amount)
    if not isinstance(payment, dict):
        current_app.logger.error("Razorpay returned an invalid payment response")
        return jsonify({"error": "Razorpay returned an invalid payment response."}), 502
    try:
        actual_amount = int(payment.get("amount", -1))
    except (TypeError, ValueError):
        return jsonify({"error": "Razorpay returned an invalid payment amount."}), 502
    if (
        payment.get("order_id") != order.razorpay_order_id
        or actual_amount != expected_amount
        or payment.get("currency") != "INR"
    ):
        return jsonify({"error": "Payment details do not match this order."}), 400
    if payment.get("status") != "captured":
        return jsonify({"error": "Razorpay has not confirmed a captured payment."}), 409

    expires_at = order.razorpay_order_expires_at
    payment_created_at = payment.get("created_at")
    if expires_at and payment_created_at:
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        try:
            created_timestamp = int(payment_created_at)
        except (TypeError, ValueError):
            return jsonify({"error": "Razorpay returned an invalid payment timestamp."}), 502
        if created_timestamp > int(expires_at.timestamp()):
            return jsonify({"error": "Payment was created after the payment window expired."}), 409

    result = db.session.execute(
        update(Order)
        .where(
            Order.id == order.id,
            Order.status == "QUEUED",
            Order.payment_status.in_(("PENDING", "FAILED")),
            Order.razorpay_order_id == order.razorpay_order_id,
        )
        .values(
            payment_status="VERIFIED",
            razorpay_payment_id=payment_id,
            razorpay_signature=signature,
        )
    )
    if result.rowcount != 1:
        db.session.rollback()
        refreshed_order = db.session.get(Order, order.id)
        if (
            refreshed_order
            and refreshed_order.payment_status == "VERIFIED"
            and refreshed_order.razorpay_payment_id == payment_id
            and refreshed_order.razorpay_signature == signature
        ):
            return jsonify({
                "message": "Payment was already verified.",
                "order": refreshed_order.to_dict(),
            }), 200
        return jsonify({"error": "Order payment state changed; refresh and try again."}), 409

    db.session.commit()
    order = db.session.get(Order, order.id)
    order_data = order.to_dict()
    socketio.emit("new_order", order_data, to="kitchen_staff")
    return jsonify({"message": "Payment verified successfully.", "order": order_data}), 200


@payments_bp.post("/orders/<int:order_id>/payment/fail")
@jwt_required()
def mark_payment_failed(order_id):
    """Record a failure only after Razorpay reports that payment as failed."""
    if get_jwt().get("role") != "student":
        return jsonify({"error": "Only students can report payment failures."}), 403
    student_id = int(get_jwt_identity())
    order = _owner_order_or_404(order_id, student_id)
    if _is_error_response(order):
        return order
    data = request.get_json(silent=True)
    payment_id = data.get("razorpay_payment_id") if isinstance(data, dict) else None
    if not isinstance(payment_id, str) or not payment_id or len(payment_id) > 100:
        return jsonify({"error": "A Razorpay payment ID is required to verify failure."}), 400
    if not RAZORPAY_CONFIGURED:
        return jsonify({"error": "Razorpay failure verification is unavailable without test credentials."}), 503
    if order.status != "QUEUED" or order.payment_status != "PENDING" or not order.razorpay_order_id:
        return jsonify({"error": "This order is not awaiting a payment result."}), 409

    client = get_razorpay_client()
    if not client:
        return jsonify({"error": "Razorpay payment service is unavailable."}), 503
    try:
        payment = client.payment.fetch(payment_id)
    except Exception:
        current_app.logger.exception("Could not confirm failed Razorpay payment")
        return jsonify({"error": "Could not confirm payment status with Razorpay."}), 502
    if not isinstance(payment, dict):
        return jsonify({"error": "Razorpay returned an invalid payment response."}), 502
    if payment.get("order_id") != order.razorpay_order_id:
        return jsonify({"error": "Payment does not belong to this order."}), 400
    if payment.get("status") != "failed":
        return jsonify({"error": "Razorpay has not confirmed this payment as failed."}), 409

    result = db.session.execute(
        update(Order)
        .where(
            Order.id == order.id,
            Order.status == "QUEUED",
            Order.payment_status == "PENDING",
            Order.razorpay_order_id == order.razorpay_order_id,
        )
        .values(payment_status="FAILED", razorpay_payment_id=payment_id)
    )
    if result.rowcount != 1:
        db.session.rollback()
        return jsonify({"error": "Order payment state changed; refresh and try again."}), 409
    db.session.commit()
    order = db.session.get(Order, order.id)
    return jsonify({"message": "Razorpay confirmed the payment failure.", "order": order.to_dict()}), 200


@payments_bp.get("/orders/<int:order_id>/payment/status")
@jwt_required()
def get_payment_status(order_id):
    """Get payment status for the order owner or kitchen staff."""
    claims = get_jwt()
    role = claims.get("role")
    student_id = int(get_jwt_identity())
    order = db.session.get(Order, order_id)
    if not order:
        return jsonify({"error": "Order not found."}), 404
    if role == "student" and order.student_id != student_id:
        return jsonify({"error": "Order not found."}), 404
    if role not in ("student", "staff"):
        return jsonify({"error": "You are not authorized to view payment status."}), 403

    return jsonify({
        "order_id": order.id,
        "payment_status": order.payment_status,
        "razorpay_order_id": order.razorpay_order_id,
        "razorpay_payment_id": order.razorpay_payment_id,
        "total_amount": float(order.total_amount),
    }), 200
