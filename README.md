# StockFlow — Digital Inventory and Sales Management System

Responsive React + TypeScript + Tailwind CSS + Express + MongoDB web application for small and medium-sized retail shops, built following [prd.md](./prd.md) and the Google Stitch UI design ([code.html](./design-preference/stitch_stockflow_inventory_and_sales_management/code.html)).

## Architecture
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts
- **Backend & Database (`server/`):** Node.js, Express.js, Mongoose ODM, MongoDB, `bcryptjs` password hashing, JWT authentication, Admin/Staff RBAC middleware, atomic stock updates with multi-item rollback protection, FEFO batch consumption, and aggregation reports.
- **2-Mode Integration:** When `VITE_API_URL` is configured in `.env.local`, the app connects directly to the live MongoDB + Express REST API. Without `.env.local`, it runs cleanly in Local Demo Mode (browser memory starting as a fresh store with `0` pre-added products).

## Local Frontend Setup
1. Install frontend dependencies:
   ```bash
   npm install
   ```
2. Start the frontend dev server:
   ```bash
   npm run dev
   ```
3. Run typecheck, unit/integration tests, and production build:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

## MongoDB Backend Setup (`server/`)
1. Ensure you have either a **MongoDB Atlas** connection string (`mongodb+srv://...`) or **MongoDB Community Server** running locally (`mongodb://127.0.0.1:27017/stockflow_db`).
2. Install backend dependencies:
   ```bash
   cd server
   npm install
   ```
3. Create `server/.env` from `server/.env.example`:
   ```env
   PORT=5000
   MONGODB_URI=your_mongodb_connection_string_here
   JWT_SECRET=replace-with-a-strong-random-secret-key
   CLIENT_ORIGIN=http://localhost:5173
   ```
4. Start the Express + MongoDB API server (automatically initializes Store Settings & default Admin/Staff accounts with `0` pre-added products):
   ```bash
   npm run dev
   ```
   *(You can also run `npm run seed` manually.)*
5. Run backend API unit tests:
   ```bash
   npm test
   ```
6. In the root folder, create `.env.local` from `.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
7. Start the frontend (`npm run dev` in the root folder). The Login screen badge will show **MongoDB API**.

## Default Login Accounts
- **Admin:** `admin@stockflow.in` (or `admin`) / `password123`
- **Staff:** `staff@stockflow.in` (or `staff`) / `password123`
