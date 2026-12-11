from datetime import datetime, timezone
from flask import Blueprint, current_app, jsonify
from sqlalchemy import text
from app.extensions import db

health_bp = Blueprint("health", __name__, url_prefix="/api")


@health_bp.get("/health")
def health_check():
    """Verify API availability and SQLite database connectivity."""
    try:
        db.session.execute(text("SELECT 1"))
        db_status = "connected"
        status_code = 200
        overall = "ok"
    except Exception:
        current_app.logger.exception("Health check database query failed")
        db_status = "error"
        status_code = 503
        overall = "degraded"

    return (
        jsonify(
            {
                "status": overall,
                "service": "canteen-preorder-api",
                "database": db_status,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        ),
        status_code,
    )
