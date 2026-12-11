from flask import Blueprint, jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required
from app.extensions import db
from app.models import Notification

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


@notifications_bp.get("")
@jwt_required()
def get_notifications():
    """Get all notifications for the authenticated user, newest first."""
    user_id = int(get_jwt_identity())
    notifications = (
        Notification.query
        .filter_by(user_id=user_id)
        .order_by(Notification.created_at.desc())
        .limit(50)
        .all()
    )
    return jsonify({
        "notifications": [n.to_dict() for n in notifications],
        "unread_count": sum(1 for n in notifications if not n.is_read),
    }), 200


@notifications_bp.patch("/<int:notification_id>/read")
@jwt_required()
def mark_read(notification_id):
    """Mark a specific notification as read."""
    user_id = int(get_jwt_identity())
    notification = Notification.query.get_or_404(notification_id)

    if notification.user_id != user_id:
        return jsonify({"error": "Not authorized."}), 403

    notification.is_read = True
    db.session.commit()
    return jsonify({"message": "Notification marked as read.", "notification": notification.to_dict()}), 200


@notifications_bp.patch("/read-all")
@jwt_required()
def mark_all_read():
    """Mark all notifications for the user as read."""
    user_id = int(get_jwt_identity())
    Notification.query.filter_by(user_id=user_id, is_read=False).update({"is_read": True})
    db.session.commit()
    return jsonify({"message": "All notifications marked as read."}), 200
