import sqlite3
from datetime import timedelta

import pytest
from sqlalchemy import URL, text
from sqlalchemy.exc import IntegrityError

from app import create_app
from app.config import TestingConfig
from app.extensions import db
from app.models import MenuItem, Notification, Order, OrderItem, PickupSlot, User
from app.utils.migrations import migrate_schema


def _create_legacy_database(path):
    connection = sqlite3.connect(path)
    connection.executescript(
        """
        PRAGMA foreign_keys = ON;
        CREATE TABLE users (
            id INTEGER NOT NULL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(150) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            role VARCHAR(20) NOT NULL,
            created_at DATETIME NOT NULL,
            CONSTRAINT ck_users_role CHECK (role IN ('student', 'staff'))
        );
        CREATE TABLE menu_items (
            id INTEGER NOT NULL PRIMARY KEY,
            name VARCHAR(120) NOT NULL,
            description TEXT NOT NULL,
            category VARCHAR(60) NOT NULL,
            price NUMERIC(10, 2) NOT NULL,
            image_url VARCHAR(500),
            is_available BOOLEAN NOT NULL,
            created_at DATETIME NOT NULL
        );
        CREATE TABLE pickup_slots (
            id INTEGER NOT NULL PRIMARY KEY,
            slot_time VARCHAR(40) NOT NULL UNIQUE,
            capacity INTEGER NOT NULL,
            booked_count INTEGER NOT NULL,
            is_active BOOLEAN NOT NULL,
            CONSTRAINT ck_pickup_slots_capacity_positive CHECK (capacity > 0),
            CONSTRAINT ck_pickup_slots_booked_non_negative CHECK (booked_count >= 0),
            CONSTRAINT ck_pickup_slots_not_overbooked CHECK (booked_count <= capacity)
        );
        CREATE TABLE orders (
            id INTEGER NOT NULL PRIMARY KEY,
            student_id INTEGER NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
            pickup_slot_id INTEGER NOT NULL REFERENCES pickup_slots (id) ON DELETE RESTRICT,
            total_amount NUMERIC(10, 2) NOT NULL,
            status VARCHAR(20) NOT NULL,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL,
            CONSTRAINT ck_orders_total_non_negative CHECK (total_amount >= 0),
            CONSTRAINT ck_orders_valid_status CHECK (
                status IN ('QUEUED', 'PREPARING', 'READY')
            )
        );
        CREATE TABLE order_items (
            id INTEGER NOT NULL PRIMARY KEY,
            order_id INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
            menu_item_id INTEGER NOT NULL REFERENCES menu_items (id) ON DELETE RESTRICT,
            quantity INTEGER NOT NULL,
            price NUMERIC(10, 2) NOT NULL
        );
        CREATE TABLE notifications (
            id INTEGER NOT NULL PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
            order_id INTEGER REFERENCES orders (id) ON DELETE CASCADE,
            message VARCHAR(500) NOT NULL,
            is_read BOOLEAN NOT NULL,
            created_at DATETIME NOT NULL
        );
        INSERT INTO users VALUES (7, 'Test Student', 'student@example.test', 'hash', 'student', '2026-01-01 00:00:00');
        INSERT INTO menu_items VALUES (11, 'Test Meal', 'Description', 'Meals', 42.00, NULL, 1, '2026-01-01 00:00:00');
        INSERT INTO pickup_slots VALUES (3, '12:00 PM', 10, 1, 1);
        INSERT INTO orders VALUES (19, 7, 3, 42.00, 'QUEUED', '2026-01-01 00:00:00', '2026-01-01 00:00:00');
        INSERT INTO order_items VALUES (23, 19, 11, 1, 42.00);
        INSERT INTO notifications VALUES (29, 7, 19, 'Order received', 0, '2026-01-01 00:00:00');
        """
    )
    connection.commit()
    connection.close()


def test_legacy_migration_preserves_rows_and_is_repeatable(tmp_path):
    database_path = tmp_path / "legacy.db"
    _create_legacy_database(database_path)
    config = type(
        "LegacyDatabaseConfig",
        (TestingConfig,),
        {"SQLALCHEMY_DATABASE_URI": URL.create("sqlite", database=str(database_path)).render_as_string()},
    )
    app = create_app(config_class=config, seed=False)

    try:
        with app.app_context():
            order = db.session.get(Order, 19)
            slot = db.session.get(PickupSlot, 3)
            assert order is not None
            assert slot is not None
            assert order.student_id == 7
            assert order.payment_status == "PENDING"
            assert order.razorpay_order_id is None
            assert slot.slot_date is not None
            assert slot.booked_count == 1
            assert OrderItem.query.filter_by(id=23).first() is not None
            assert Notification.query.filter_by(id=29).first() is not None
            assert MenuItem.query.filter_by(id=11).first() is not None
            assert User.query.filter_by(id=7).first() is not None

            order.status = "CANCELLED"
            db.session.commit()

            another_day = slot.slot_date + timedelta(days=1)
            db.session.add(
                PickupSlot(
                    slot_date=another_day,
                    slot_time=slot.slot_time,
                    capacity=10,
                    booked_count=0,
                    is_active=True,
                )
            )
            db.session.commit()

            with pytest.raises(IntegrityError):
                db.session.add(
                    PickupSlot(
                        slot_date=another_day,
                        slot_time=slot.slot_time,
                        capacity=10,
                        booked_count=0,
                        is_active=True,
                    )
                )
                db.session.commit()
            db.session.rollback()

            migrate_schema()
            assert Order.query.count() == 1
            assert PickupSlot.query.count() == 2
            assert db.session.execute(text("PRAGMA foreign_key_check")).all() == []
    finally:
        with app.app_context():
            db.session.remove()
            db.engine.dispose()
