import sqlite3
from datetime import datetime, timedelta, timezone

from app.extensions import db


_IST = timezone(timedelta(hours=5, minutes=30))
_ORDER_COLUMNS = (
    "id",
    "student_id",
    "pickup_slot_id",
    "total_amount",
    "status",
    "payment_status",
    "razorpay_order_id",
    "razorpay_payment_id",
    "razorpay_signature",
    "idempotency_key",
    "razorpay_order_expires_at",
    "created_at",
    "updated_at",
)
_ORDER_STATUSES = ("QUEUED", "PREPARING", "READY", "COLLECTED", "CANCELLED")
_PAYMENT_STATUSES = ("PENDING", "VERIFIED", "FAILED", "REFUNDED")


def _table_exists(cursor: sqlite3.Cursor, table_name: str) -> bool:
    return (
        cursor.execute(
            "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?",
            (table_name,),
        ).fetchone()
        is not None
    )


def _columns(cursor: sqlite3.Cursor, table_name: str) -> set[str]:
    return {row[1] for row in cursor.execute(f'PRAGMA table_info("{table_name}")')}


def _has_unique_index(cursor: sqlite3.Cursor, table_name: str, columns: tuple[str, ...]) -> bool:
    indexes = cursor.execute(f'PRAGMA index_list("{table_name}")').fetchall()
    for index in indexes:
        if not index[2]:
            continue
        indexed_columns = tuple(
            row[2]
            for row in cursor.execute(f'PRAGMA index_info("{index[1]}")')
        )
        if indexed_columns == columns:
            return True
    return False


def _rebuild_pickup_slots(cursor: sqlite3.Cursor, columns: set[str]) -> None:
    expected_columns = {"id", "slot_date", "slot_time", "capacity", "booked_count", "is_active"}
    legacy_columns = expected_columns - {"slot_date"}
    if columns - expected_columns or not legacy_columns.issubset(columns):
        raise RuntimeError("Unexpected pickup_slots schema; refusing to discard unknown columns.")
    if _table_exists(cursor, "pickup_slots_migrating"):
        raise RuntimeError("Found an unfinished pickup_slots_migrating table; migration stopped.")

    cursor.execute(
        """
        CREATE TABLE pickup_slots_migrating (
            id INTEGER NOT NULL PRIMARY KEY,
            slot_date DATE NOT NULL,
            slot_time VARCHAR(40) NOT NULL,
            capacity INTEGER NOT NULL,
            booked_count INTEGER NOT NULL,
            is_active BOOLEAN NOT NULL,
            CONSTRAINT ck_pickup_slots_capacity_positive CHECK (capacity > 0),
            CONSTRAINT ck_pickup_slots_booked_non_negative CHECK (booked_count >= 0),
            CONSTRAINT ck_pickup_slots_not_overbooked CHECK (booked_count <= capacity)
        )
        """
    )

    today_ist = datetime.now(_IST).date().isoformat()
    if "slot_date" in columns:
        cursor.execute(
            """
            INSERT INTO pickup_slots_migrating
                (id, slot_date, slot_time, capacity, booked_count, is_active)
            SELECT id, slot_date, slot_time, capacity, booked_count, is_active
            FROM pickup_slots
            """
        )
    else:
        cursor.execute(
            """
            INSERT INTO pickup_slots_migrating
                (id, slot_date, slot_time, capacity, booked_count, is_active)
            SELECT id, ?, slot_time, capacity, booked_count, is_active
            FROM pickup_slots
            """,
            (today_ist,),
        )
    cursor.execute("DROP TABLE pickup_slots")
    cursor.execute("ALTER TABLE pickup_slots_migrating RENAME TO pickup_slots")
    cursor.execute(
        "CREATE INDEX IF NOT EXISTS ix_pickup_slots_slot_date ON pickup_slots (slot_date)"
    )
    cursor.execute(
        "CREATE INDEX IF NOT EXISTS ix_pickup_slots_is_active ON pickup_slots (is_active)"
    )


def _rebuild_orders(cursor: sqlite3.Cursor, columns: set[str], table_sql: str) -> None:
    legacy_columns = {
        "id",
        "student_id",
        "pickup_slot_id",
        "total_amount",
        "status",
        "created_at",
        "updated_at",
    }
    if columns - set(_ORDER_COLUMNS) or not legacy_columns.issubset(columns):
        raise RuntimeError("Unexpected orders schema; refusing to discard unknown columns.")
    if _table_exists(cursor, "orders_migrating"):
        raise RuntimeError("Found an unfinished orders_migrating table; migration stopped.")

    has_payment_status = "payment_status" in columns
    needs_rebuild = (
        not set(_ORDER_COLUMNS).issubset(columns)
        or any(f"'{status}'" not in table_sql for status in _ORDER_STATUSES)
        or (has_payment_status and any(f"'{status}'" not in table_sql for status in _PAYMENT_STATUSES))
    )
    if not needs_rebuild:
        return

    cursor.execute(
        """
        CREATE TABLE orders_migrating (
            id INTEGER NOT NULL PRIMARY KEY,
            student_id INTEGER NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
            pickup_slot_id INTEGER NOT NULL REFERENCES pickup_slots (id) ON DELETE RESTRICT,
            total_amount NUMERIC(10, 2) NOT NULL,
            status VARCHAR(20) NOT NULL,
            payment_status VARCHAR(20) NOT NULL,
            razorpay_order_id VARCHAR(100),
            razorpay_payment_id VARCHAR(100),
            razorpay_signature VARCHAR(200),
            idempotency_key VARCHAR(64),
            razorpay_order_expires_at DATETIME,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL,
            CONSTRAINT ck_orders_total_non_negative CHECK (total_amount >= 0),
            CONSTRAINT ck_orders_valid_status CHECK (
                status IN ('QUEUED', 'PREPARING', 'READY', 'COLLECTED', 'CANCELLED')
            ),
            CONSTRAINT ck_orders_valid_payment_status CHECK (
                payment_status IN ('PENDING', 'VERIFIED', 'FAILED', 'REFUNDED')
            )
        )
        """
    )

    expressions = []
    for column in _ORDER_COLUMNS:
        if column in columns:
            expressions.append(column)
        elif column == "payment_status":
            expressions.append("'PENDING'")
        else:
            expressions.append("NULL")
    cursor.execute(
        f"""
        INSERT INTO orders_migrating ({", ".join(_ORDER_COLUMNS)})
        SELECT {", ".join(expressions)} FROM orders
        """
    )
    cursor.execute("DROP TABLE orders")
    cursor.execute("ALTER TABLE orders_migrating RENAME TO orders")
    for index_name, column_name in (
        ("ix_orders_student_id", "student_id"),
        ("ix_orders_pickup_slot_id", "pickup_slot_id"),
        ("ix_orders_status", "status"),
        ("ix_orders_payment_status", "payment_status"),
    ):
        cursor.execute(
            f'CREATE INDEX IF NOT EXISTS "{index_name}" ON orders ("{column_name}")'
        )


def migrate_schema() -> None:
    """Apply repeatable, data-preserving SQLite schema upgrades."""
    if db.engine.dialect.name != "sqlite":
        raise RuntimeError("The bundled schema migration currently supports SQLite only.")

    connection = db.engine.raw_connection()
    cursor = connection.cursor()
    try:
        cursor.execute("PRAGMA foreign_keys = OFF")
        connection.commit()
        cursor.execute("BEGIN IMMEDIATE")
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version INTEGER PRIMARY KEY,
                name VARCHAR(120) NOT NULL,
                applied_at DATETIME NOT NULL
            )
            """
        )

        if _table_exists(cursor, "pickup_slots"):
            slot_columns = _columns(cursor, "pickup_slots")
            rebuild_slots = (
                "slot_date" not in slot_columns
                or _has_unique_index(cursor, "pickup_slots", ("slot_time",))
            )
            if rebuild_slots:
                _rebuild_pickup_slots(cursor, slot_columns)

            if not _has_unique_index(cursor, "pickup_slots", ("slot_date", "slot_time")):
                cursor.execute(
                    """
                    CREATE UNIQUE INDEX uq_pickup_slots_date_time
                    ON pickup_slots (slot_date, slot_time)
                    """
                )
            cursor.execute(
                "CREATE INDEX IF NOT EXISTS ix_pickup_slots_slot_date ON pickup_slots (slot_date)"
            )
            cursor.execute(
                "CREATE INDEX IF NOT EXISTS ix_pickup_slots_is_active ON pickup_slots (is_active)"
            )

        if _table_exists(cursor, "orders"):
            order_sql_row = cursor.execute(
                "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'orders'"
            ).fetchone()
            _rebuild_orders(cursor, _columns(cursor, "orders"), order_sql_row[0] or "")
            order_columns = _columns(cursor, "orders")
            if "idempotency_key" not in order_columns:
                cursor.execute("ALTER TABLE orders ADD COLUMN idempotency_key VARCHAR(64)")
            if "razorpay_order_expires_at" not in order_columns:
                cursor.execute(
                    "ALTER TABLE orders ADD COLUMN razorpay_order_expires_at DATETIME"
                )
            if not _has_unique_index(
                cursor,
                "orders",
                ("student_id", "idempotency_key"),
            ):
                cursor.execute(
                    """
                    CREATE UNIQUE INDEX uq_orders_student_id_idempotency_key
                    ON orders (student_id, idempotency_key)
                    """
                )
                cursor.execute(
                    """
                    INSERT OR IGNORE INTO schema_migrations (version, name, applied_at)
                    VALUES (3, 'payment-order-expiration', ?)
                    """,
                    (datetime.now(timezone.utc).isoformat(),),
                )

        violations = cursor.execute("PRAGMA foreign_key_check").fetchall()
        if violations:
            raise RuntimeError(f"Database migration found foreign-key violations: {violations}")

        integrity = cursor.execute("PRAGMA integrity_check").fetchone()[0]
        if integrity != "ok":
            raise RuntimeError(f"Database migration failed SQLite integrity check: {integrity}")

        cursor.execute(
            """
            INSERT OR IGNORE INTO schema_migrations (version, name, applied_at)
            VALUES (1, 'pickup-dates-and-order-payments', ?)
            """,
            (datetime.now(timezone.utc).isoformat(),),
        )
        cursor.execute(
            """
            INSERT OR IGNORE INTO schema_migrations (version, name, applied_at)
            VALUES (2, 'order-idempotency', ?)
            """,
            (datetime.now(timezone.utc).isoformat(),),
        )
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        cursor.close()
        try:
            connection.execute("PRAGMA foreign_keys = ON")
            connection.commit()
        finally:
            connection.close()
