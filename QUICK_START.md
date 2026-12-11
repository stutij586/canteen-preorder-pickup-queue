# Quick Start Guide

## Canteen Pre-Order & Pickup Queue

**Get the application running in 5 minutes!**

---

## Prerequisites

Ensure you have:
- **Python 3.9+** installed
- **Node.js 16+** and npm installed
- Terminal/Command Prompt access

---

## Installation

### 1. Backend Setup (3 steps)

```bash
# Navigate to backend folder
cd backend

# Create and activate virtual environment
python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # macOS/Linux

# Install Python dependencies
pip install -r requirements.txt
```

### 2. Frontend Setup (2 steps)

```bash
# Navigate to frontend folder (new terminal)
cd frontend

# Install Node dependencies
npm install
```

---

## Running the Application

### Start Backend Server

```bash
cd backend
.venv\Scripts\activate  # Activate venv if not already active
python run.py
```

âœ… Backend running on **http://localhost:5000**

### Start Frontend Development Server

```bash
# Open NEW terminal window
cd frontend
npm run dev
```

âœ… Frontend running on **http://localhost:5173**

---

## Demo Accounts

The database is automatically seeded on first run.

### Student Account
```
Email:    student@canteen.edu
Password: [Use locally configured demo password]
```

### Kitchen Staff Account
```
Email:    kitchen@canteen.edu
Password: Kitchen@123
```

---

## Testing the Complete Flow

1. **Open Browser:** http://localhost:5173

2. **Student Login:**
   - Click "Sign In"
   - Use student credentials above
   - You'll see the Student Dashboard

3. **Place an Order:**
   - Click "Food Menu" in sidebar
   - Add some food items to cart
   - Click "View Cart" button
   - Click "Proceed to Checkout"
   - Select a pickup time slot
   - Click "Place Order"

4. **Kitchen Staff Login (Different Tab/Window):**
   - Open http://localhost:5173 in a new browser tab
   - Sign in with kitchen staff credentials
   - You'll see the Kitchen Dashboard

5. **Process the Order:**
   - Find the order in "Queued" section
   - Click "Start Preparing"
   - Order moves to "Preparing"
   - Click "Mark Ready"
   - Order moves to "Ready"

6. **Verify Real-Time Updates:**
   - Switch back to the student tab
   - Navigate to "My Orders"
   - See the status updated automatically
   - Check "Notifications" for the ready alert

---

## Troubleshooting

### Backend won't start
- Make sure virtual environment is activated
- Check if port 5000 is already in use
- Verify all dependencies installed: `pip list`

### Frontend won't start
- Delete `node_modules` and run `npm install` again
- Check if port 5173 is available
- Verify Node.js version: `node --version` (should be 16+)

### Socket.IO not connecting
- Ensure backend is running first
- Check browser console for errors
- Verify CORS settings in backend/.env

### Database errors
- Delete `backend/instance/canteen.db` and restart
- Database will be recreated with seed data

---

## Health Check

Test if backend is working:

```bash
curl http://localhost:5000/api/health
```

Expected response:
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-12-11T..."
}
```

---

## Project Structure

```
CANTEEN_PRE-ORDER_&_PICKUP_QUEUE/
â”œâ”€â”€ backend/          # Flask Python API
â”‚   â”œâ”€â”€ app/         # Application code
â”‚   â”œâ”€â”€ run.py       # Entry point
â”‚   â””â”€â”€ .env         # Configuration
â”œâ”€â”€ frontend/         # React + Vite
â”‚   â”œâ”€â”€ src/         # Source code
â”‚   â””â”€â”€ package.json # Dependencies
â””â”€â”€ README.md         # Full documentation
```

---

## Need More Help?

ðŸ“– Read the full **[README.md](./README.md)** for detailed documentation
ðŸ§ª Review API endpoints and testing instructions in README

---

**Team CODE NEXUS | AWS Archathon 2026**

*"Order Smart, Skip the Queue, Collect on Time."*
