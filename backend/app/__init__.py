import secrets

from flask import Flask, jsonify
from sqlalchemy import event
from sqlalchemy.engine import Engine
from app.config import Config
from app.extensions import cors, db, jwt, socketio
from app.routes import register_blueprints
from app.sockets import register_socket_events
from app.utils.migrations import migrate_schema
from app.utils.seed import seed_database


@event.listens_for(Engine, "connect")
def _set_sqlite_pragma(dbapi_connection, _connection_record):
    """Enable SQLite foreign key constraints on every connection."""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.execute("PRAGMA busy_timeout=30000")
    cursor.close()


def create_app(config_class=Config, seed: bool = True) -> Flask:
    """Application factory for Canteen Pre-Order & Pickup Queue backend."""
    flask_app = Flask(__name__)
    flask_app.config.from_object(config_class)
    _configure_signing_secrets(flask_app)

    db.init_app(flask_app)
    jwt.init_app(flask_app)
    cors.init_app(
        flask_app,
        resources={r"/api/*": {"origins": flask_app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )
    socketio.init_app(flask_app, cors_allowed_origins=flask_app.config["CORS_ORIGINS"])

    _register_jwt_handlers(jwt)
    register_blueprints(flask_app)
    register_socket_events()

    with flask_app.app_context():
        import app.models  # noqa: F401 - ensure models are registered before create_all

        db.create_all()
        migrate_schema()
        if seed:
            seed_database()

    return flask_app


def _configure_signing_secrets(flask_app: Flask) -> None:
    secret_names = ("SECRET_KEY", "JWT_SECRET_KEY")
    if flask_app.config.get("TESTING"):
        for name in secret_names:
            flask_app.config[name] = secrets.token_urlsafe(48)
        return

    placeholder_markers = ("replace-with", "change-me", "placeholder", "your-")
    for name in secret_names:
        value = flask_app.config.get(name)
        if (
            not isinstance(value, str)
            or len(value.strip()) < 32
            or any(marker in value.lower() for marker in placeholder_markers)
        ):
            raise RuntimeError(
                f"{name} must be set to a unique random value of at least 32 characters."
            )
    if flask_app.config["SECRET_KEY"] == flask_app.config["JWT_SECRET_KEY"]:
        raise RuntimeError("SECRET_KEY and JWT_SECRET_KEY must use different values.")


def _register_jwt_handlers(jwt_manager) -> None:
    @jwt_manager.expired_token_loader
    def expired_token_callback(_jwt_header, _jwt_payload):
        return jsonify({"error": "Your session has expired. Please log in again."}), 401

    @jwt_manager.invalid_token_loader
    def invalid_token_callback(_reason):
        return jsonify({"error": "Invalid authentication token."}), 401

    @jwt_manager.unauthorized_loader
    def missing_token_callback(_reason):
        return jsonify({"error": "Authentication credentials are required."}), 401
