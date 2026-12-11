from app.routes.auth import auth_bp
from app.routes.health import health_bp
from app.routes.menu import menu_bp
from app.routes.notifications import notifications_bp
from app.routes.orders import orders_bp
from app.routes.payments import payments_bp
from app.routes.slots import slots_bp


def register_blueprints(app) -> None:
    app.register_blueprint(health_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(menu_bp)
    app.register_blueprint(slots_bp)
    app.register_blueprint(orders_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(payments_bp)
