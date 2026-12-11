from flask import request
from flask_jwt_extended import decode_token
from flask_socketio import join_room
from app.extensions import socketio


def register_socket_events() -> None:
    """Register Socket.IO connection and room-authorization handlers."""

    @socketio.on("connect")
    def handle_connect(auth=None):
        token = None
        if isinstance(auth, dict):
            token = auth.get("token")
        if not token:
            auth_header = request.headers.get("Authorization", "")
            if auth_header.startswith("Bearer "):
                token = auth_header.split(" ", 1)[1].strip()
        if not token:
            token = request.args.get("token")

        if not token:
            # Allow unauthenticated health/ping or reject? Reject unauthorized socket connections
            # so private order channels cannot be joined anonymously.
            return False

        try:
            decoded = decode_token(token)
            user_id = decoded.get("sub")
            role = decoded.get("role")
            if not user_id:
                return False

            join_room(f"user_{user_id}")
            if role == "staff":
                join_room("kitchen_staff")
            return True
        except Exception:
            return False
