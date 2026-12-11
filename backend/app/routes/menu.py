from flask import Blueprint, current_app, jsonify
from flask_jwt_extended import jwt_required
from app.models import MenuItem

menu_bp = Blueprint("menu", __name__, url_prefix="/api/menu")


@menu_bp.get("")
@jwt_required()
def get_menu():
    """Get all menu items with availability status."""
    try:
        items = MenuItem.query.order_by(MenuItem.category, MenuItem.name).all()
        return jsonify({"items": [item.to_dict() for item in items]}), 200
    except Exception:
        current_app.logger.exception("Failed to retrieve menu")
        return jsonify({"error": "Failed to retrieve menu."}), 500


@menu_bp.get("/categories")
@jwt_required()
def get_categories():
    """Get all unique menu categories."""
    try:
        categories = (
            MenuItem.query.with_entities(MenuItem.category)
            .distinct()
            .order_by(MenuItem.category)
            .all()
        )
        return jsonify({"categories": [cat[0] for cat in categories]}), 200
    except Exception:
        current_app.logger.exception("Failed to retrieve menu categories")
        return jsonify({"error": "Failed to retrieve categories."}), 500
