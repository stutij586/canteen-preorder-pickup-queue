import pytest
from flask import jsonify
from app import create_app
from app.config import Config, TestingConfig
from app.extensions import db, socketio
from app.models import MenuItem, Notification, Order, PickupSlot, User
import app.routes.menu as menu_routes
import app.routes.payments as payment_routes
from app.utils.decorators import role_required


def _login(client, email="student@canteen.edu", password="test-only-student-password"):
    response = client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )
    assert response.status_code == 200
    return response.get_json()["access_token"]


@pytest.fixture()
def app():
    class TestAppConfig(TestingConfig):
        DEMO_STUDENT_PASSWORD = "test-only-student-password"
        DEMO_STAFF_PASSWORD = "test-only-staff-password"

    app = create_app(config_class=TestAppConfig, seed=True)

    @app.get("/api/test/staff-only")
    @role_required("staff")
    def staff_only_probe():
        return jsonify({"ok": True}), 200

    yield app

    with app.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


def test_health_check(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.get_json()
    assert payload["status"] == "ok"
    assert payload["database"] == "connected"
    assert payload["service"] == "canteen-preorder-api"


def test_non_testing_app_rejects_placeholder_signing_secrets():
    weak_config = type(
        "WeakSecretConfig",
        (Config,),
        {
            "SECRET_KEY": "replace-with-a-random-secret",
            "JWT_SECRET_KEY": "a" * 64,
        },
    )
    with pytest.raises(RuntimeError, match="SECRET_KEY"):
        create_app(config_class=weak_config, seed=False)


def test_non_testing_app_rejects_reused_signing_secrets():
    shared_secret = "a" * 64
    weak_config = type(
        "ReusedSecretConfig",
        (Config,),
        {
            "SECRET_KEY": shared_secret,
            "JWT_SECRET_KEY": shared_secret,
        },
    )
    with pytest.raises(RuntimeError, match="must use different values"):
        create_app(config_class=weak_config, seed=False)


def test_seed_creates_demo_accounts_menu_and_slots(app):
    with app.app_context():
        assert User.query.filter_by(email="student@canteen.edu", role="student").first() is not None
        assert User.query.filter_by(email="kitchen@canteen.edu", role="staff").first() is not None
        assert MenuItem.query.count() == 12
        assert PickupSlot.query.count() == 35


def test_menu_database_errors_do_not_expose_exception_details(client, monkeypatch):
    class BrokenMenuQuery:
        def order_by(self, *_args):
            raise RuntimeError("sensitive database exception detail")

    class BrokenMenuItem:
        query = BrokenMenuQuery()

    monkeypatch.setattr(menu_routes, "MenuItem", BrokenMenuItem)
    token = _login(client)
    response = client.get(
        "/api/menu",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 500
    assert response.get_json()["error"] == "Failed to retrieve menu."
    assert "sensitive database exception detail" not in response.get_data(as_text=True)


def test_student_registration_and_password_hashing(client, app):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Priya Verma",
            "email": "priya@canteen.edu",
            "password": "StrongPassword123",
        },
    )
    assert response.status_code == 201
    payload = response.get_json()
    assert payload["user"]["role"] == "student"
    assert payload["user"]["email"] == "priya@canteen.edu"
    assert "access_token" in payload

    with app.app_context():
        saved_user = User.query.filter_by(email="priya@canteen.edu").first()
        assert saved_user is not None
        assert saved_user.password_hash != "StrongPassword123"
        assert saved_user.check_password("StrongPassword123")


def test_register_rejects_staff_role_escalation(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Sneaky User",
            "email": "sneaky@canteen.edu",
            "password": "Password123",
            "role": "staff",
        },
    )
    assert response.status_code == 403


def test_register_validation_and_duplicate_email(client):
    bad_email = client.post(
        "/api/auth/register",
        json={"name": "Test User", "email": "not-an-email", "password": "Password123"},
    )
    assert bad_email.status_code == 400

    short_pw = client.post(
        "/api/auth/register",
        json={"name": "Test User", "email": "short@canteen.edu", "password": "123"},
    )
    assert short_pw.status_code == 400

    duplicate = client.post(
        "/api/auth/register",
        json={"name": "Duplicate", "email": "student@canteen.edu", "password": "Password123"},
    )
    assert duplicate.status_code == 409


def test_login_and_me_and_rbac(client):
    # Missing token on /me
    unauth = client.get("/api/auth/me")
    assert unauth.status_code == 401

    # Invalid password
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "student@canteen.edu", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    # Student login
    student_login = client.post(
        "/api/auth/login",
        json={"email": "student@canteen.edu", "password": "test-only-student-password"},
    )
    assert student_login.status_code == 200
    student_token = student_login.get_json()["access_token"]

    me_resp = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {student_token}"},
    )
    assert me_resp.status_code == 200
    assert me_resp.get_json()["user"]["role"] == "student"

    # Student blocked from staff endpoint
    forbidden = client.get(
        "/api/test/staff-only",
        headers={"Authorization": f"Bearer {student_token}"},
    )
    assert forbidden.status_code == 403

    # Staff login & access
    staff_login = client.post(
        "/api/auth/login",
        json={"email": "kitchen@canteen.edu", "password": "test-only-staff-password"},
    )
    assert staff_login.status_code == 200
    staff_token = staff_login.get_json()["access_token"]

    allowed = client.get(
        "/api/test/staff-only",
        headers={"Authorization": f"Bearer {staff_token}"},
    )
    assert allowed.status_code == 200


def test_order_creation_is_idempotent_and_cancellation_releases_capacity(client, app):
    token = _login(client)
    with app.app_context():
        slot = next(
            slot
            for slot in PickupSlot.query.filter_by(is_active=True).all()
            if slot.remaining_capacity and not slot.is_expired
        )
        item = MenuItem.query.filter_by(is_available=True).first()
        slot_id = slot.id
        item_id = item.id
        initial_booked_count = slot.booked_count

    headers = {
        "Authorization": f"Bearer {token}",
        "Idempotency-Key": "order-test-request-001",
    }
    payload = {
        "pickup_slot_id": slot_id,
        "items": [{"menu_item_id": item_id, "quantity": 2}],
    }
    first = client.post("/api/orders", json=payload, headers=headers)
    assert first.status_code == 201
    order_id = first.get_json()["order"]["id"]
    assert first.get_json()["order"]["payment_status"] == "PENDING"

    repeated = client.post("/api/orders", json=payload, headers=headers)
    assert repeated.status_code == 200
    assert repeated.get_json()["order"]["id"] == order_id

    changed_payload = {
        "pickup_slot_id": slot_id,
        "items": [{"menu_item_id": item_id, "quantity": 3}],
    }
    reused_key = client.post("/api/orders", json=changed_payload, headers=headers)
    assert reused_key.status_code == 409

    with app.app_context():
        assert db.session.get(PickupSlot, slot_id).booked_count == initial_booked_count + 1
        assert db.session.get(Order, order_id) is not None

    cancelled = client.post(f"/api/orders/{order_id}/cancel", headers=headers)
    assert cancelled.status_code == 200
    assert cancelled.get_json()["order"]["status"] == "CANCELLED"
    assert client.post(f"/api/orders/{order_id}/cancel", headers=headers).status_code == 400
    with app.app_context():
        assert db.session.get(PickupSlot, slot_id).booked_count == initial_booked_count


def test_kitchen_status_workflow_requires_verified_payment(client, app):
    with app.app_context():
        student = User.query.filter_by(role="student").first()
        slot = next(
            slot
            for slot in PickupSlot.query.filter_by(is_active=True).all()
            if not slot.is_expired
        )
        pending_order = Order(
            student_id=student.id,
            pickup_slot_id=slot.id,
            total_amount=1,
            status="QUEUED",
            payment_status="PENDING",
        )
        paid_order = Order(
            student_id=student.id,
            pickup_slot_id=slot.id,
            total_amount=1,
            status="QUEUED",
            payment_status="VERIFIED",
        )
        db.session.add_all([pending_order, paid_order])
        db.session.commit()
        pending_id = pending_order.id
        paid_id = paid_order.id

    student_token = _login(client)
    staff_token = _login(client, "kitchen@canteen.edu", "test-only-staff-password")
    headers = {"Authorization": f"Bearer {staff_token}"}
    student_socket = socketio.test_client(app, auth={"token": student_token})
    kitchen_socket = socketio.test_client(app, auth={"token": staff_token})
    assert student_socket.is_connected()
    assert kitchen_socket.is_connected()

    blocked = client.patch(
        f"/api/kitchen/orders/{pending_id}/status",
        json={"status": "PREPARING"},
        headers=headers,
    )
    assert blocked.status_code == 400

    for status in ("PREPARING", "READY", "COLLECTED"):
        response = client.patch(
            f"/api/kitchen/orders/{paid_id}/status",
            json={"status": status},
            headers=headers,
        )
        assert response.status_code == 200
        assert response.get_json()["order"]["status"] == status
        student_events = student_socket.get_received()
        kitchen_events = kitchen_socket.get_received()
        if status == "PREPARING":
            assert any(event["name"] == "order_status_update" for event in student_events)
            assert any(event["name"] == "order_updated" for event in kitchen_events)
        if status == "READY":
            assert any(event["name"] == "notification" for event in student_events)

    with app.app_context():
        assert Notification.query.filter_by(order_id=paid_id).count() == 1
        assert db.session.get(Order, paid_id).status == "COLLECTED"

    student_socket.disconnect()
    kitchen_socket.disconnect()


def test_unconfigured_payment_never_marks_client_claim_as_verified(client, app, monkeypatch):
    token = _login(client)
    with app.app_context():
        slot = next(
            slot
            for slot in PickupSlot.query.filter_by(is_active=True).all()
            if slot.remaining_capacity and not slot.is_expired
        )
        item = MenuItem.query.filter_by(is_available=True).first()
        slot_id, item_id = slot.id, item.id
    order_response = client.post(
        "/api/orders",
        json={
            "pickup_slot_id": slot_id,
            "items": [{"menu_item_id": item_id, "quantity": 1}],
        },
        headers={
            "Authorization": f"Bearer {token}",
            "Idempotency-Key": "payment-unconfigured-001",
        },
    )
    assert order_response.status_code == 201
    order_id = order_response.get_json()["order"]["id"]
    monkeypatch.setattr(payment_routes, "RAZORPAY_CONFIGURED", False)

    create_response = client.post(
        f"/api/orders/{order_id}/payment",
        headers={"Authorization": f"Bearer {token}"},
    )
    verify_response = client.post(
        f"/api/orders/{order_id}/payment/verify",
        json={
            "razorpay_payment_id": "pay_client_claim",
            "razorpay_signature": "client_supplied_signature",
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert create_response.status_code == 503
    assert verify_response.status_code == 503
    with app.app_context():
        order = db.session.get(Order, order_id)
        assert order.payment_status == "PENDING"
        assert order.razorpay_order_id is None
        assert order.razorpay_payment_id is None
