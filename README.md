# Canteen Pre-Order & Pickup Queue

**"Order Smart, Skip the Queue, Collect on Time."**

A modern, full-stack digital canteen ordering platform built for **AWS Archathon 2026** by **Team CODE NEXUS**.

This application connects students and kitchen staff through a smart pre-ordering system with capacity-locked pickup time slots and real-time order status updates.

---

## 🚀 Project Objective

Build a digital platform that solves:
- Long physical queues at college canteens
- Overcrowding and disorganized food collection
- Waiting time and inefficient order management

### Key Features

**For Students:**
- Browse food menu by category
- Build cart and calculate total
- Select available 15-minute pickup slots with real-time capacity
- Place orders with backend slot capacity enforcement
- Track order status live with Socket.IO and a REST polling fallback
- Receive in-app notifications when order is ready
- View order history
- Pay through Razorpay Checkout when test credentials are configured

**For Kitchen Staff:**
- Real-time incoming order dashboard
- Grouped order views by status
- One-click status advancement (QUEUED → PREPARING → READY)
- Live Socket.IO broadcasts with REST polling fallback
- Orders appear in the kitchen only after payment is verified

---

## 🛠️ Technology Stack

### Frontend
- **React 18** – UI framework
- **Vite** – Fast build tooling
- **Tailwind CSS** – Utility-first styling
- **React Router DOM** – Client-side routing
- **Axios** – HTTP client
- **Socket.IO Client** – Real-time communication
- **Lucide React** – Icon system

### Backend
- **Python 3** with **Flask** – Web framework
- **Flask-CORS** – Cross-origin resource sharing
- **Flask-SocketIO** – WebSocket server
- **Flask-SQLAlchemy** – ORM for database operations
- **Flask-JWT-Extended** – JWT authentication
- **SQLite** – Local database; AWS migration is planned, not implemented
- **python-dotenv** – Environment configuration
- **Razorpay** – Server-verified test-mode payments

### Real-Time Communication
- **Flask-SocketIO** + **Socket.IO Client** – Authenticated event-based communication
- REST polling refreshes order data when a socket connection is unavailable

---

## 🎨 Design System

### Official Color Palette

```
Primary Background:    #101010
Secondary Background:  #181818
Card Background:       #222222
Elevated Card:         #292929

Primary Orange:        #FF7900
Secondary Orange:      #FF9A3C
Red Accent:            #E53935
Success Green:         #22C55E

Text Primary:          #FFFFFF
Text Secondary:        #B3B3B3
Text Muted:            #858585
Borders:               #333333
```

The entire UI follows a **premium BLACK + ORANGE + RED** theme with:
- Deep black backgrounds
- Orange for primary actions and active states
- Red for errors and warnings
- Green for success states
- No purple, violet, indigo, or blue colors

---

## 📂 Project Structure

```
CANTEEN_PRE-ORDER_&_PICKUP_QUEUE/
├── backend/
│   ├── app/
│   │   ├── models/        # SQLAlchemy database models
│   │   ├── routes/        # API endpoint blueprints
│   │   ├── sockets/       # Socket.IO event handlers
│   │   ├── utils/         # Migrations, seed data, timestamps, and decorators
│   │   ├── __init__.py    # Flask app factory
│   │   ├── config.py      # Configuration
│   │   └── extensions.py  # Flask extension instances
│   ├── tests/             # Test files
│   ├── .env               # Environment variables (not committed)
│   ├── .env.example       # Environment template
│   ├── requirements.txt   # Python dependencies
│   └── run.py             # Flask entry point
├── frontend/
│   ├── src/
│   │   ├── components/    # Reusable React components
│   │   ├── context/       # React Context providers
│   │   ├── pages/         # Page-level components
│   │   ├── services/      # API service modules
│   │   ├── App.jsx        # App routing
│   │   ├── main.jsx       # React entry point
│   │   └── index.css      # Global styles
│   ├── .env               # Frontend environment variables
│   ├── .env.example       # Frontend env template
│   ├── package.json       # Node dependencies
│   ├── vite.config.js     # Vite configuration
│   └── public/images/food # Local menu images and fallbacks
├── README.md              # Setup and feature overview
└── TECHNICAL_ARCHITECTURE.md
```

---

## ⚙️ Installation & Setup

### Prerequisites

- **Python 3.9+** (with pip)
- **Node.js 16+** (with npm)
- **Git**

### 1. Clone the Repository

```powershell
git clone <repository-url>
Set-Location -LiteralPath 'CANTEEN_PRE-ORDER_&_PICKUP_QUEUE'
```

### 2. Backend Setup

```powershell
Set-Location .\backend

# Create virtual environment
py -3 -m venv .venv

# Install dependencies without requiring activation
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# Copy environment template
if (-not (Test-Path -LiteralPath .env)) {
    Copy-Item -LiteralPath .env.example -Destination .env
} else {
    Write-Output 'Keeping existing .env; review it manually.'
}
```

**Backend `.env` Variables:**
```env
FLASK_ENV=development
SECRET_KEY=replace-with-a-random-secret-of-at-least-32-characters
JWT_SECRET_KEY=replace-with-a-different-random-secret-of-at-least-32-characters
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

# Optional local demo accounts; replace both password placeholders before startup
DEMO_STUDENT_EMAIL=student@canteen.edu
DEMO_STUDENT_PASSWORD=replace-with-a-local-student-demo-password
DEMO_STAFF_EMAIL=kitchen@canteen.edu
DEMO_STAFF_PASSWORD=replace-with-a-local-staff-demo-password

# Optional. Payments remain unavailable until real Razorpay test credentials are set.
RAZORPAY_KEY_ID=rzp_test_your_key_id_here
RAZORPAY_KEY_SECRET=your_key_secret_here
```

Generate two different signing secrets in PowerShell, then copy the output into
the matching `.env` entries:

```powershell
.\.venv\Scripts\python.exe -c "import secrets; print('SECRET_KEY=' + secrets.token_urlsafe(48)); print('JWT_SECRET_KEY=' + secrets.token_urlsafe(48))"
```

The backend refuses missing, short, or placeholder signing secrets. Demo
password placeholders are not seeded; choose local values before the first
startup if you need the demo accounts. Demo credentials are applied only when
those users are first created; changing `.env` later does not reset existing
accounts.

Use only credentials issued by the Razorpay test dashboard. The server verifies
the checkout signature and captured payment with Razorpay before marking an order
paid. Never use live credentials in local development. Razorpay checkout has
not been tested because credentials are intentionally not configured.

### 3. Frontend Setup

```powershell
Set-Location ..\frontend

# Install dependencies
npm install

# Copy environment template
if (-not (Test-Path -LiteralPath .env)) {
    Copy-Item -LiteralPath .env.example -Destination .env
} else {
    Write-Output 'Keeping existing .env; review it manually.'
}
```

**Frontend `.env` Variables:**
```env
VITE_API_BASE_URL=/api
VITE_SOCKET_URL=
VITE_RAZORPAY_KEY_ID=
```

Vite proxies local API and Socket.IO requests. Every `VITE_` variable is
bundled into browser code; never place backend secrets, passwords, or private
API keys in frontend environment variables.

---

## 🚀 Running the Application

### Start Backend Server

```powershell
Set-Location .\backend
.\.venv\Scripts\python.exe run.py
```

Backend will run on **http://localhost:5000**

### Start Frontend Development Server

Open a **new terminal**:

```powershell
Set-Location .\frontend
npm run dev
```

Frontend will run on **http://localhost:5173**

---

## 👤 Demo Accounts

The database seeds demo accounts only when non-placeholder demo passwords are
configured in `backend\.env`. The login-page buttons fill the demo email only;
enter the local password you configured.

Student registration is available without a demo student account. Public
registration cannot create kitchen staff accounts.

---

## 🧪 Testing the Application

### Complete Workflow Test

1. **Landing Page**
   - Visit http://localhost:5173
   - Verify health check shows "API & SQLite Live"
   - Click "Order Now" or "Sign In"

2. **Student Registration** (optional)
   - Click "Create a Student Account"
   - Register with name, email, password
   - Should auto-login after registration

3. **Student Login**
   - Use the demo email and locally configured password, or register a student
   - Should redirect to Student Dashboard

4. **Browse Menu**
   - Navigate to "Food Menu"
   - Filter by category (Snacks, Beverages, Main Course, etc.)
   - Add items to cart
   - View cart slide-out panel

5. **Checkout**
   - Proceed to checkout
   - Review order summary
   - Select a pickup time slot with available capacity
   - Click "Place Order"
   - Verify slot capacity decreases

6. **Order Confirmation**
   - View order ID, pickup time, and items
   - The order is initially QUEUED with payment PENDING; its pickup slot is reserved
   - It is not sent to the kitchen until payment is verified

7. **Complete Test Payment**
   - Configure real Razorpay test credentials in `backend\.env` and the public test key ID in `frontend\.env`
   - Complete checkout with Razorpay's test-mode flow
   - Without credentials, payment remains unavailable and the order stays out of the kitchen queue

8. **Kitchen Staff Login** (new browser or incognito)
   - Sign out from student account
   - Login with the kitchen email and locally configured password
   - Should redirect to Kitchen Dashboard

9. **Kitchen Order Management**
   - See the new order in "Queued" section
   - Click "Start Preparing"
   - Order moves to "Preparing" section
   - Click "Mark Ready"
   - Order moves to "Ready" section
   - Click "Mark Collected" after pickup

10. **Student Order Tracking** (back to student session)
   - Navigate to "My Orders"
   - See live status update (no refresh needed)
   - Verify the order reaches COLLECTED after kitchen handoff
   - Check "Notifications" for ready alert

### Testing Slot Capacity Protection

1. Place 10 orders for the same slot (use multiple student accounts or manually)
2. Attempt an 11th booking for the same slot
3. Backend should return 409 error: "Pickup slot is fully booked"
4. Frontend should show slot as "Fully Booked"

---

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` – Register new student
- `POST /api/auth/login` – Login (student or staff)
- `GET /api/auth/me` – Get current user (JWT required)

### Menu
- `GET /api/menu` – Get all menu items
- `GET /api/menu/categories` – Get unique categories

### Pickup Slots
- `GET /api/slots` – Get all active slots with availability
- `GET /api/slots/availability` – Get real-time capacity summary

### Orders (Student)
- `POST /api/orders` – Place new order (transactional slot booking)
- `GET /api/orders/my` – Get authenticated student's orders
- `GET /api/orders/<order_id>` – Get specific order
- `POST /api/orders/<order_id>/cancel` – Cancel order (QUEUED only)

### Orders (Kitchen Staff)
- `GET /api/kitchen/orders` – Get all orders grouped by status
- `PATCH /api/kitchen/orders/<order_id>/status` – Update order status

### Payments
- `GET /api/payment/config` – Get public Razorpay test-key configuration
- `POST /api/orders/<order_id>/payment` – Create or reuse a Razorpay payment order
- `POST /api/orders/<order_id>/payment/verify` – Verify signature and captured payment
- `POST /api/orders/<order_id>/payment/fail` – Confirm a failed payment with Razorpay
- `GET /api/orders/<order_id>/payment/status` – Get payment status

Payment creation, verification, and failure confirmation return 503 until valid
Razorpay test credentials are configured. A paid order cannot be cancelled
automatically; this application does not issue refunds.

### Notifications
- `GET /api/notifications` – Get user notifications
- `PATCH /api/notifications/<notification_id>/read` – Mark as read
- `PATCH /api/notifications/read-all` – Mark all as read

### System
- `GET /api/health` – Health check and database status

---

## 🔄 Real-Time Socket.IO Events

### Client → Server
- `connect` (with JWT auth token)

### Server → Client

**To Student (private room: `user_{id}`):**
- `order_placed` – Confirmation after placing order
- `order_status_update` – Status changed by kitchen staff
- `notification` – Notification created (order ready, etc.)

**To Kitchen Staff (room: `kitchen_staff`):**
- `new_order` – New order placed by any student
- `order_updated` – Order status changed by another staff member

When Socket.IO cannot connect, the frontend refreshes the relevant order list
through authenticated REST requests every five seconds. Polling stops once the
socket reconnects or the user signs out.

---

## 🧪 Running Tests

```powershell
Set-Location .\backend
.\.venv\Scripts\python.exe -m pytest -q

Set-Location ..\frontend
npm test
npm run build
```

Automated tests cover migrations and data preservation, authentication and role
authorization, idempotent ordering, pickup capacity/concurrency, cancellation,
kitchen status transitions, payment-unconfigured behavior, and timezone
formatting. A real Razorpay checkout still requires test credentials and a
gateway-backed checkout session.

---

## 🌟 Development Phases

### ✅ Phase 1: Project Foundation (COMPLETED)
- ✅ Folder structure
- ✅ React + Vite + Tailwind CSS setup
- ✅ Flask + SQLAlchemy + SQLite setup
- ✅ JWT authentication
- ✅ Database models (Users, MenuItems, PickupSlots, Orders, OrderItems, Notifications)
- ✅ Protected routes
- ✅ Landing page with premium BLACK+ORANGE+RED theme
- ✅ Login and registration pages
- ✅ Socket.IO configuration

### ✅ Phase 2: Student Module (COMPLETED)
- ✅ Food menu with category filtering
- ✅ Shopping cart with localStorage persistence
- ✅ Pickup slot selection with real-time capacity
- ✅ Order placement with backend slot locking
- ✅ Order confirmation page
- ✅ Order history with live status updates
- ✅ Notifications panel

### ✅ Phase 3: Kitchen Module (COMPLETED)
- ✅ Kitchen staff dashboard
- ✅ Order sections by status (QUEUED, PREPARING, READY)
- ✅ One-click status advancement
- ✅ Real-time order arrivals
- ✅ Live status broadcasts to students

### ✅ Phase 4: Real-Time Features (COMPLETED)
- ✅ Socket.IO authentication and room management
- ✅ Real-time order placement notifications
- ✅ Live status updates without refresh
- ✅ In-app notification system
- ✅ Automatic dashboard synchronization

### ✅ Phase 5: Focused Testing (COMPLETED)
- ✅ Data-preserving schema migration tests
- ✅ Order placement, idempotency, and capacity/concurrency tests
- ✅ Authentication and role authorization tests
- ✅ Cancellation and kitchen status workflow tests
- ✅ Socket.IO event propagation tests
- ✅ Timezone formatting tests
- ⏳ Live Razorpay checkout validation (requires test credentials)

### 🔜 Phase 6: AWS Integration (PLANNED)
- ⏳ AWS Amplify (Frontend deployment)
- ⏳ Amazon Cognito (Authentication)
- ⏳ API Gateway + Lambda (Backend APIs)
- ⏳ DynamoDB (Database)
- ⏳ EventBridge + SNS/SES (Notifications)
- ⏳ CloudWatch (Monitoring)

---

## 🔐 Security Features

- ✅ **Password Hashing** – Werkzeug secure password storage
- ✅ **JWT Authentication** – Token-based auth with expiration
- ✅ **Role-Based Access Control** – Student vs. Kitchen Staff separation
- ✅ **Protected API Endpoints** – All sensitive routes require auth
- ✅ **Protected Frontend Routes** – React Router guards
- ✅ **Server-Side Validation** – Input validation on all APIs
- ✅ **Environment Variables** – Signing secrets are required and placeholders are rejected
- ✅ **Secret Exclusion** – `.env`, databases, backups, and private-key files are ignored by Git
- ✅ **CORS Configuration** – Restricted origin access
- ✅ **Database Transactions** – Atomic slot capacity updates
- ✅ **Foreign Key Constraints** – Referential integrity
- ✅ **Check Constraints** – Business rule enforcement

## 🗄️ Database Backup and Recovery

The canonical local database is `backend\instance\canteen.db`. Stop the backend
before restoring a database. From the project root, create a consistent,
timestamped SQLite backup using Python's built-in SQLite backup API:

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

To restore, first stop the backend and verify the chosen backup. Preserve the
current database before replacing it:

```powershell
$database = '.\backend\instance\canteen.db'
$backup = '.\backend\instance\canteen-backup-YYYYMMDD-HHMMSS.db'
$beforeRestore = ".\backend\instance\canteen-before-restore-$(Get-Date -Format yyyyMMdd-HHmmss).db"
Copy-Item -LiteralPath $database -Destination $beforeRestore
Copy-Item -LiteralPath $backup -Destination $database
```

Replace the example backup filename with the exact file to restore. Keep
database files and backups local; they contain application data and are excluded
from Git.

---

## 🏗️ Proposed AWS Architecture (Phase 6)

The table below is a future target only. The current application is a local
Flask, SQLite, and Vite implementation; no AWS services, DynamoDB adapter, or
AWS deployment configuration has been implemented.

| Local (Phase 1-5) | AWS Production (Phase 6) |
|-------------------|--------------------------|
| React (Vite dev) | AWS Amplify |
| Flask JWT | Amazon Cognito |
| Flask routes | API Gateway + Lambda |
| SQLite | DynamoDB |
| SQLAlchemy | DynamoDB SDK |
| Flask-SocketIO | AppSync / API Gateway WebSocket |
| In-memory notifications | SNS + SES |
| Local logging | CloudWatch Logs |

---

## 🐛 Known Issues & Limitations

- Currently uses SQLite (single-file database, not for production scale)
- Socket.IO uses in-memory adapter (not horizontally scalable)
- Razorpay test checkout requires credentials from the Razorpay test dashboard
- Refunds are not implemented; orders with verified payment cannot be cancelled
- No admin panel for managing menu items (Phase 6+)
- Menu images are bundled locally; unknown or broken paths use a local fallback
- See [TECHNICAL_ARCHITECTURE.md](./TECHNICAL_ARCHITECTURE.md) for database,
  order, payment, real-time, and timezone behavior

---

## 🤝 Contributing

This project was built for **AWS Archathon 2026** by **Team CODE NEXUS**.

### Team Members
- Project Lead & Full-Stack Developer
- UI/UX Designer
- Backend Architect
- Database Designer

---

## 📄 License

This project is submitted for AWS Archathon 2026 educational purposes.

---

## 📞 Support & Contact

For questions or issues related to this project:
- Create an issue in the repository
- Contact Team CODE NEXUS via Archathon channels

---

## 🎯 Project Status

**Current Status:** Core student and kitchen workflows are implemented; migrations,
payment safeguards, local images, polling fallback, and focused tests are in place.

**Remaining validation:** Complete a live Razorpay test checkout after configuring
test credentials; the gateway flow is not verified by local tests.

**Target:** AWS Archathon 2026 Demonstration

---

**Built with ❤️ by Team CODE NEXUS**

*"Order Smart, Skip the Queue, Collect on Time."*
