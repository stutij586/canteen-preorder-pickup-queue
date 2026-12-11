# Technical Architecture

## Application layout

- `frontend/` contains the React/Vite client. The Vite development server proxies
  `/api` and `/socket.io` to Flask on port 5000.
- `backend/app/` contains the Flask application factory, API blueprints,
  SQLAlchemy models, Socket.IO handlers, and utilities.
- The default SQLite database is `backend/instance/canteen.db`. Flask resolves
  `sqlite:///canteen.db` relative to its instance directory.
- Food images and the broken-image fallback are served from
  `frontend/public/images/food/`.

## Startup and database safety

The application factory registers models, creates any missing tables, runs the
repeatable SQLite schema migrations, and then applies idempotent demo/menu/slot
seeding. Migrations add pickup dates and payment/idempotency fields while
preserving existing user, menu, order, order-item, notification, and slot rows.
Legacy undated slots are assigned the migration-day date in Asia/Kolkata; their
IDs, capacities, and booked counts are retained.

Before applying schema changes to an existing database, create and verify a
separate backup. Migrations refuse unexpected columns or unfinished migration
tables rather than silently discarding unknown schema. The migration checks
SQLite integrity and foreign-key consistency before committing.

The local database is not tracked in Git. From the project root, a consistent
backup can be made while the backend is stopped, using the Python standard
library's SQLite backup API:

```powershell
$database = '.\backend\instance\canteen.db'
$backup = ".\backend\instance\canteen-backup-$(Get-Date -Format yyyyMMdd-HHmmss).db"
@'
import sqlite3
import sys

with sqlite3.connect(sys.argv[1]) as source:
    with sqlite3.connect(sys.argv[2]) as destination:
        source.backup(destination)
'@ | .\backend\.venv\Scripts\python.exe - $database $backup
```

For recovery, stop the backend, check the selected backup, preserve the current
database to a separate file, and only then copy the chosen backup to
`backend\instance\canteen.db`. Never delete or overwrite the only copy of the
database.

## Configuration and deployment status

`SECRET_KEY` and `JWT_SECRET_KEY` must be distinct, random values of at least
32 characters in the ignored `backend\.env`. Placeholder or missing values
prevent non-test startup. Optional demo accounts are created only when local
demo passwords are configured; changing those values does not reset existing
password hashes.

Razorpay credentials are intentionally not configured in this checkout.
Payment creation and verification use server-side gateway checks, but a real
test-mode checkout remains untested until valid Razorpay test credentials are
configured. `VITE_` variables are public browser-bundle values; only the
Razorpay public key ID belongs in the frontend environment.

AWS services and DynamoDB are a planned deployment, not part of the current
local implementation. The application currently runs on Flask, SQLite, and
the Vite development server.

## Order lifecycle and capacity

Students create orders using authenticated API requests with an
`Idempotency-Key`. The backend serializes SQLite reservations with an immediate
transaction and increments slot capacity only when the slot remains active and
below capacity. A repeated key with the same order payload returns the existing
order; reusing the key for a different payload is rejected.

Kitchen status transitions are constrained to `QUEUED → PREPARING → READY →
COLLECTED`. Kitchen actions require staff authorization and verified payment.
Students may cancel only queued orders with no verified payment; the pickup
reservation is released in the same transaction. If a Razorpay payment order is
still open, cancellation waits for its expiry and a server-side gateway check.
The current cancellation behavior does not issue refunds.

## Payments

Razorpay is optional for local startup. Checkout is enabled only with a
`rzp_test_` key ID and a configured secret. The backend creates or reuses
gateway orders and verifies the Razorpay signature, payment/order association,
amount, INR currency, captured status, and payment window before marking a local
order as verified. Client-provided success claims are not trusted. If credentials
are absent, payment operations return an explicit unavailable response rather
than simulating success.

Use test credentials only in local development. A successful end-to-end gateway
checkout requires a configured Razorpay test account and a browser checkout
session; automated local tests do not pretend to verify a payment.

## Real-time updates

Socket.IO connections authenticate with the JWT. Students join their own user
room; staff additionally joins the kitchen room. Order and notification events
are emitted to those rooms. If the socket is unavailable, the frontend polls the
authenticated student or kitchen order endpoint every five seconds, and stops
polling when the socket reconnects or the user signs out.

## Timezone and pickup dates

Pickup slots store an explicit calendar date and a local pickup time. Backend
slot generation and expiration use `Asia/Kolkata`; timestamps are serialized as
UTC instants. The frontend formats timestamps in `Asia/Kolkata` and handles
date-only pickup values separately, avoiding accidental browser-local date shifts.

## Validation commands

From `backend/`:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

From `frontend/`:

```powershell
npm test
npm run build
```

Live Razorpay checkout remains unverified until real test credentials are
configured. Database migrations, API/auth behavior, concurrency, frontend
timezone tests, and the production frontend build can be validated locally.
