from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from threading import Barrier

from sqlalchemy import URL
from flask_jwt_extended import create_access_token

from app import create_app
from app.config import TestingConfig
from app.extensions import db
from app.models import MenuItem, PickupSlot, User


def test_concurrent_orders_cannot_overbook_a_single_slot(tmp_path):
    database_path = tmp_path / "concurrent.db"
    config = type(
        "ConcurrentDatabaseConfig",
        (TestingConfig,),
        {"SQLALCHEMY_DATABASE_URI": URL.create("sqlite", database=str(database_path)).render_as_string()},
    )
    app = create_app(config_class=config, seed=False)

    try:
        with app.app_context():
            student = User(name="Concurrent Student", email="concurrent@example.test", role="student")
            student.set_password("StrongPassword123")
            item = MenuItem(
                name="Test Meal",
                description="Meal for a concurrency test",
                category="Meals",
                price=25,
                image_url=None,
                is_available=True,
            )
            slot = PickupSlot(
                slot_date=(datetime.now(timezone.utc) + timedelta(days=2)).date(),
                slot_time="12:00 PM",
                capacity=1,
                booked_count=0,
                is_active=True,
            )
            db.session.add_all([student, item, slot])
            db.session.commit()
            student_id, item_id, slot_id = student.id, item.id, slot.id
            token = create_access_token(
                identity=str(student.id),
                additional_claims={"role": "student", "email": student.email},
            )

        barrier = Barrier(2)

        def place_order(key):
            with app.test_client() as client:
                barrier.wait(timeout=10)
                return client.post(
                    "/api/orders",
                    json={
                        "pickup_slot_id": slot_id,
                        "items": [{"menu_item_id": item_id, "quantity": 1}],
                    },
                    headers={
                        "Authorization": f"Bearer {token}",
                        "Idempotency-Key": key,
                    },
                ).status_code

        with ThreadPoolExecutor(max_workers=2) as executor:
            statuses = list(executor.map(place_order, ("concurrent-key-0001", "concurrent-key-0002")))

        assert sorted(statuses) == [201, 409]
        with app.app_context():
            refreshed_slot = db.session.get(PickupSlot, slot_id)
            assert refreshed_slot.booked_count == 1
            assert User.query.filter_by(id=student_id).count() == 1
            assert db.session.execute(db.select(PickupSlot)).scalars().one().booked_count == 1
    finally:
        with app.app_context():
            db.session.remove()
            db.engine.dispose()
