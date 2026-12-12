# StockFlow — Digital Inventory and Sales Management System

Responsive React + TypeScript + Tailwind CSS + Supabase web application for small and medium-sized retail shops, built following [prd.md](./prd.md) and the Google Stitch UI design ([code.html](./design-preference/stitch_stockflow_inventory_and_sales_management/code.html)).

## Architecture
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts
- **Backend & Database:** Supabase PostgreSQL, Supabase Authentication, Row Level Security (RLS), transactional PostgreSQL RPCs (`process_sale`, `record_purchase`), and Supabase Edge Function (`admin-manage-user`)
- **Dual-Mode Integration:** When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured in `.env.local`, the app operates directly against live Supabase PostgreSQL & Auth. Without `.env.local`, it runs cleanly in Local Demo Mode using `src/data/mockData.ts`.

## Local Development Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the local dev server:
   ```bash
   npm run dev
   ```
3. Run typecheck, unit/integration tests, and production build:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

## Supabase Backend Setup
1. Create a Supabase project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, execute the migrations in order:
   1. `supabase/migrations/001_schema.sql` (8 core tables + `product_batches`, `stock_movements`, `notifications`, `store_settings`, constraints, triggers, indexes)
   2. `supabase/migrations/002_rls_policies.sql` (Admin & Staff RLS policies)
   3. `supabase/migrations/003_rpc_functions.sql` (Auth helpers, atomic `process_sale`, `record_purchase`, notification refresh, reorder suggestions, analytics)
   4. `supabase/migrations/004_seed_data.sql` (Sample catalog, suppliers, batches, store settings)
3. Deploy the Admin User Management Edge Function (requires Supabase CLI):
   ```bash
   supabase functions deploy admin-manage-user
   ```
4. Create `.env.local` from `.env.example`:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
   *(Never place `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` or any `VITE_` variable.)*
5. Create initial Admin & Staff accounts in **Authentication → Users** (`admin@stockflow.in`, `staff@stockflow.in`) and run the role promotion SQL snippet at the bottom of `004_seed_data.sql`.

## Demo Credentials (Local Demo Mode)
- **Admin:** `admin@stockflow.in` (or `admin`) / `password123`
- **Staff:** `staff@stockflow.in` (or `staff`) / `password123`
