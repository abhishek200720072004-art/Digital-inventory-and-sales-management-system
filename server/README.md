# StockFlow MongoDB + Express Backend (`server/`)

This folder contains the Node.js + Express + **MongoDB** (via Mongoose) REST API backend for the Digital Inventory and Sales Management System.

## Structure
- `src/config/mongodb.js` — Connects Mongoose to MongoDB (`MONGODB_URI`).
- `src/models/` — 11 MongoDB schemas (`User`, `Category`, `Product`, `ProductBatch`, `Supplier`, `Purchase`, `Sale`, `StockMovement`, `Notification`, `StoreSettings`, `Counter`).
- `src/routes/` — Express REST endpoints (`/api/auth`, `/api/categories`, `/api/products`, `/api/inventory`, `/api/suppliers`, `/api/purchases`, `/api/sales`, `/api/alerts`, `/api/reports`, `/api/users`, `/api/settings`).
- `src/middleware/auth.js` — JWT verification and Admin/Staff role-based access control.
- `src/seed.js` — Initializes Store Settings and default Admin/Staff accounts with `0` pre-added products.

## Setup
1. Open `server/.env` (copy from `.env.example` if missing) and set `MONGODB_URI` to your MongoDB Atlas or local MongoDB URL.
2. Install dependencies & start the server:
   ```bash
   npm install
   npm run dev
   ```
3. Verify MongoDB connectivity at `http://localhost:5000/api/health` (`"dbState": 1`).
