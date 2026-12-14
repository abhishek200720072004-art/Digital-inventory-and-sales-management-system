# StockFlow — Digital Inventory and Sales Management System

Responsive React + TypeScript + Tailwind CSS web application for small and medium-sized retail shops, built following [prd.md](./prd.md) and the Google Stitch UI design ([code.html](./design-preference/stitch_stockflow_inventory_and_sales_management/code.html)).

## Architecture
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts
- **Supported Backends (3-Mode Integration):**
  1. **MongoDB + Express REST API (`server/`):** Express.js, Mongoose ODM, bcryptjs password hashing, JWT authentication, Admin/Staff RBAC middleware, atomic stock updates with multi-item rollback protection, FEFO batch consumption, and aggregation reports. Activated when `VITE_API_URL` is set in `.env.local`.
  2. **Supabase Backend (`supabase/`):** Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS), transactional RPCs (`process_sale`, `record_purchase`), and Edge Function (`admin-manage-user`). Activated when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in `.env.local`.
  3. **Local Demo Mode:** Runs cleanly without backend env vars using `src/data/mockData.ts`.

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

## Option A: MongoDB Backend Setup (`server/`)
1. Ensure you have either **MongoDB Community Server** running locally (`mongodb://127.0.0.1:27017/stockflow_db`) or a **MongoDB Atlas** connection string.
2. Install backend dependencies:
   ```bash
   cd server
   npm install
   ```
3. Create `server/.env` from `server/.env.example`:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/stockflow_db
   JWT_SECRET=replace-with-a-strong-random-secret-key
   CLIENT_ORIGIN=http://localhost:5173
   ```
4. Seed initial shop data, categories, products, suppliers, and Admin/Staff accounts:
   ```bash
   npm run seed
   ```
5. Start the Express + MongoDB API server (also auto-seeds if the database is empty):
   ```bash
   npm run dev
   ```
6. Run backend API integration tests (uses `mongodb-memory-server` + `supertest`):
   ```bash
   npm test
   ```
7. In the root folder, create `.env.local` from `.env.example` and enable `VITE_API_URL`:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
8. Start the frontend (`npm run dev` in the root folder). The Login screen will display **MongoDB API**.

## Option B: Supabase Backend Setup (`supabase/`)
1. Create a Supabase project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, execute the migrations in order:
   1. `supabase/migrations/001_schema.sql`
   2. `supabase/migrations/002_rls_policies.sql`
   3. `supabase/migrations/003_rpc_functions.sql`
   4. `supabase/migrations/004_seed_data.sql`
3. Deploy the Admin User Management Edge Function (requires Supabase CLI):
   ```bash
   supabase functions deploy admin-manage-user
   ```
4. Create `.env.local` from `.env.example`:
   ```env
   VITE_API_URL=
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
   *(Never place `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` or any `VITE_` variable.)*
5. Create initial Admin & Staff accounts in **Authentication → Users** (`admin@stockflow.in`, `staff@stockflow.in`) and run the role promotion SQL snippet at the bottom of `004_seed_data.sql`.

## Demo Credentials (MongoDB Seeded & Local Demo Mode)
- **Admin:** `admin@stockflow.in` (or `admin`) / `password123`
- **Staff:** `staff@stockflow.in` (or `staff`) / `password123`
