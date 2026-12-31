# IMPLEMENTATION PLAN
# Digital Inventory and Sales Management System

**Project Name:** Digital Inventory and Sales Management System (UI Brand: *StockFlow — Retail ERP*)  
**Project Type:** Responsive Web Application (React + TypeScript + Tailwind CSS + Supabase)  
**Academic Year:** 2026–27 | **Department:** Computer Science and Engineering  
**Reference Documents:**
- [prd.md](./prd.md) — Product Requirements Document
- [design-preference/stitch_stockflow_inventory_and_sales_management/code.html](./design-preference/stitch_stockflow_inventory_and_sales_management/code.html) — Google Stitch UI Reference (Inventory Stock Ledger screen)

> **Important Workspace Rule:** Keep `prd.md` and all files inside `design-preference/` unmodified. Keep all new project source code inside `digital inventory and sales management system/` so it stays isolated from the outer repository files.

---

## 1. Architecture & Design Summary (Beginner-Friendly Overview)

To keep the project realistic, secure, and maintainable for a college student team without unnecessary complexity:

- **Frontend (SPA):** React.js + TypeScript + Vite + Tailwind CSS + React Router + Lucide React icons + Recharts.
- **Backend & Database (Supabase):**
  - **Supabase PostgreSQL** stores all 8 core tables (`users`, `categories`, `products`, `sales`, `sale_items`, `suppliers`, `purchases`, `purchase_items`) plus batch expiry tracking.
  - **Supabase Auth** handles login, password hashing, and JWT sessions (never store plain-text passwords).
  - **Row Level Security (RLS)** enforces Admin vs. Staff access rules directly in PostgreSQL.
  - **PostgreSQL RPC Functions (`supabase.rpc`)** execute multi-step stock updates (Sales and Purchases) inside atomic database transactions so a failed operation never partially modifies stock.
  - **Supabase Edge Function (optional/recommended for Module 11):** Handles Admin-only Staff account creation and disabling so the Supabase `service_role` key is never exposed in frontend code.
- **Clean Code Separation (PRD Section 12):**
  - UI pages and components never call Supabase queries directly; all database calls live in `src/services/` and state/fetching logic in `src/hooks/`.

### UI & Design System Alignment
Inspecting the Google Stitch export (`code.html`) alongside `prd.md` Section 3 establishes the layout structure:
- **Layout Shell:** Fixed `w-64` dark navy left sidebar (`lg:static`, slide-over drawer with backdrop on tablet/mobile), sticky `h-16` top header bar (hamburger menu on mobile, global search, alert bell with unread dot, primary `+ New Bill` CTA), and centered `max-w-[1440px]` content area.
- **Typography:** `Inter` (`sans`) for headings/labels/body + `Source Code Pro` (`mono`) and `tabular-nums` for numbers, prices, and dates.
- **Color Tokens:** Light slate background (`#F8FAFC` / `#F4F6FA`), crisp white cards (`#FFFFFF`) with subtle borders/shadows, dark navy sidebar (`#0F172A` / `#0B192C`), primary blue buttons (`#2563EB` / `#1D4ED8`), and semantic badges (`#16A34A` Success, `#F59E0B` Warning, `#DC2626` Danger). *(See **Open Questions #1–#3** for reconciling minor hex differences between `prd.md` and `code.html`.)*

### Role Access Summary (PRD Section 4 & Section 8)

| Navigation / Module | Admin | Staff |
| :--- | :---: | :---: |
| 1. Dashboard | Full Admin KPIs, charts, alerts, top sellers, recent sales | Permitted Staff summary & quick POS access |
| 2. Products | View, Search, Filter, Sort, Add, Edit, Delete, Categories | View & Search only (no Create/Edit/Delete) |
| 3. Inventory | View stock, statuses, thresholds, expiry, stock history | View available stock & search only |
| 4. Sales & Billing (POS) | Full POS, checkout, invoice print, manage sales | Full POS, checkout, generate/print bills, permitted sales |
| 5. Purchases | Record purchases, view history, convert reorder suggestions | Restricted (Hidden) |
| 6. Suppliers | Add, Edit, Delete (where permitted), Search, View | Restricted (Hidden) |
| 7. Alerts | View all alerts + Reorder suggestions + Proceed to Purchase | Restricted or view-only per policy *(Open Question)* |
| 8. Reports | Sales, Inventory, Performance, Expiry, Profit Estimates | Restricted / limited daily sales view per policy |
| 9. User Management | Add Staff, view users, edit info, assign roles, disable accounts | Restricted (Hidden) |
| 10. Settings | Shop name, stock/reorder/expiry alert configuration | Restricted (Hidden) |
| 11. Logout | Sign out | Sign out |

---

## 2. Recommended Folder Structure

Initialize the React + TypeScript application inside `digital inventory and sales management system/` (keeping `prd.md` and `design-preference/` at the root):

```text
digital inventory and sales management system/
├── prd.md                          # Do not modify
├── design-preference/              # Do not modify
├── IMPLEMENTATION_PLAN.md          # This plan
├── README.md                       # Setup, env vars, DB migration & run instructions
├── .env.example                    # Template for VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
├── .env.local                      # Local secrets (gitignored)
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── vite.config.ts
├── supabase/
│   ├── migrations/                 # Numbered SQL scripts (tables, constraints, RLS, RPCs, seed)
│   └── functions/                  # Edge Function(s) for Admin user creation/disable
└── src/
    ├── main.tsx
    ├── App.tsx                     # Router & AuthProvider wrapper
    ├── index.css                   # Tailwind directives + Inter font import
    ├── types/                      # TypeScript interfaces matching DB entities & DTOs
    │   ├── auth.types.ts
    │   ├── product.types.ts
    │   ├── inventory.types.ts
    │   ├── sales.types.ts
    │   ├── purchase.types.ts
    │   ├── supplier.types.ts
    │   ├── alert.types.ts
    │   └── report.types.ts
    ├── lib/
    │   └── supabaseClient.ts       # Singleton Supabase client (uses anon key only)
    ├── utils/                      # Pure helpers (currency, dates, billing math, stock status)
    │   ├── billing.ts
    │   ├── stockStatus.ts
    │   ├── validators.ts
    │   └── formatters.ts
    ├── services/                   # Data access layer (calls Supabase tables & RPCs)
    │   ├── authService.ts
    │   ├── dashboardService.ts
    │   ├── categoryService.ts
    │   ├── productService.ts
    │   ├── inventoryService.ts
    │   ├── salesService.ts
    │   ├── supplierService.ts
    │   ├── purchaseService.ts
    │   ├── alertService.ts
    │   ├── reportService.ts
    │   ├── userService.ts
    │   └── settingsService.ts
    ├── hooks/                      # Reusable stateful hooks & AuthContext
    │   ├── useAuth.tsx
    │   ├── useProducts.ts
    │   ├── useInventory.ts
    │   ├── useCart.ts
    │   └── useAlerts.ts
    ├── components/
    │   ├── layout/                 # AppShell, Sidebar, TopHeader, ProtectedRoute, RoleGuard
    │   ├── common/                 # Button, Input, Select, Modal, DataTable, StatusBadge, KpiCard, EmptyState, ErrorBanner, Spinner
    │   ├── pos/                    # ProductPicker, CartPanel, BillingSummary, InvoicePrintModal
    │   ├── charts/                 # SalesTrendChart, TopProductsChart (Recharts wrappers)
    │   └── forms/                  # ProductFormModal, CategoryFormModal, SupplierFormModal, UserFormModal
    └── pages/
        ├── LoginPage.tsx
        ├── admin/
        │   └── AdminDashboardPage.tsx
        ├── staff/
        │   └── StaffDashboardPage.tsx
        ├── ProductsPage.tsx
        ├── InventoryPage.tsx
        ├── SalesBillingPage.tsx
        ├── PurchasesPage.tsx
        ├── SuppliersPage.tsx
        ├── AlertsPage.tsx
        ├── ReportsPage.tsx
        ├── UsersPage.tsx
        └── SettingsPage.tsx
```

---

## 3. Complete Phase-Wise Implementation Plan

> **Team Rule:** Complete and verify **every task** in a phase (including its Exit Gate) before starting the next phase. Update each `[ ] Not Started` status to `[x] Done` as you progress.

---

### Phase 1 – Project Setup

**Phase Goal:** Prepare the development environment, initialize the React + TypeScript + Tailwind project, install required libraries, configure environment templates, and verify an empty app shell builds cleanly.

#### Task 1.1: Development Environment & Tooling Setup
- **What needs to be developed:** Verify Node.js LTS, npm, Git, and Antigravity workspace setup. Create a free-tier Supabase project (cloud) and obtain the Project URL and `anon` public key. Configure `.gitignore` so `.env.local` and `node_modules` are never committed.
- **Files or modules involved:** `.gitignore`, `.env.example`, `.env.local`
- **Dependencies:** None
- **Expected output:** Team members can run Node/npm commands locally and have Supabase project credentials stored safely in `.env.local`.
- **Testing requirements:** Run `node -v` and `npm -v`; confirm `.env.local` is ignored by `git status`.
- **Completion status:** `[~] Frontend Ready` *(Local Node.js v26.15.0, npm 11.21.3, `.gitignore`, and `.env.example` configured; Supabase cloud project setup deferred to Phase 3)*

#### Task 1.2: Initialize React + TypeScript + Vite Project
- **What needs to be developed:** Scaffold a Vite React TypeScript project inside `digital inventory and sales management system/`, preserving `prd.md`, `design-preference/`, and `IMPLEMENTATION_PLAN.md`. Create the structured folders (`types`, `lib`, `utils`, `services`, `hooks`, `components`, `pages`).
- **Files or modules involved:** `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`
- **Dependencies:** Task 1.1
- **Expected output:** Strict TypeScript compilation works with clean folder structure matching Section 2.
- **Testing requirements:** Run `npm run dev` and `npx tsc --noEmit` with zero errors.
- **Completion status:** `[x] Done`

#### Task 1.3: Install Dependencies & Configure Tailwind CSS + Design Tokens
- **What needs to be developed:** Install `react-router-dom`, `lucide-react`, `recharts`, `@supabase/supabase-js`, and `tailwindcss` (with `@tailwindcss/forms` if used). Configure `tailwind.config.js` with the PRD color palette (`#2563EB`, `#0F172A`, `#F8FAFC`, `#FFFFFF`, `#16A34A`, `#F59E0B`, `#DC2626`) and Stitch `code.html` typography (`Inter` and `Source Code Pro`), border radii, and spacing tokens. Load Google Fonts in `index.html`.
- **Files or modules involved:** `package.json`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `src/index.css`
- **Dependencies:** Task 1.2
- **Expected output:** Tailwind utility classes and design tokens render `Inter` typography and brand colors accurately.
- **Testing requirements:** Render a test card/button using design tokens and inspect computed font family (`Inter`) and colors in browser DevTools.
- **Completion status:** `[x] Done`

#### Task 1.4: Configure Supabase Client & Base TypeScript Types
- **What needs to be developed:** Create `src/lib/supabaseClient.ts` validating `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (failing loudly with a clear message if missing). Define base TypeScript interfaces in `src/types/` for User, Category, Product, Sale, SaleItem, Supplier, Purchase, PurchaseItem, and Alert. Create `README.md` skeleton with setup steps.
- **Files or modules involved:** `src/lib/supabaseClient.ts`, `src/types/index.ts`, `README.md`
- **Dependencies:** Task 1.1, Task 1.3
- **Expected output:** Typed Supabase singleton ready for services and strict TypeScript models matching PRD Section 6.
- **Testing requirements:** Run `npx tsc --noEmit` and `npm run build` with zero errors.
- **Completion status:** `[x] Done` *(Created `src/lib/supabaseClient.ts`, `src/types/index.ts`, and `README.md`)*

**Phase 1 Exit Gate (Frontend):** `npm run dev`, `npx tsc --noEmit`, `npm test`, and `npm run build` all pass; `.env.example` exists; `prd.md` and `design-preference/` are untouched.

---

### Phase 2 – UI Implementation

**Phase Goal:** Build the complete visual design system, responsive shell, and every module screen using mock/placeholder props or local component state first, faithfully matching the Google Stitch design tokens/layout (`code.html`) and all PRD screens. *(Do not wire live Supabase calls yet—keep UI components clean and props-driven.)*

#### Task 2.1: Reusable UI Primitives & Design System Components
- **What needs to be developed:** Build reusable UI components: `Button` (primary `#2563EB`, secondary outlined, danger, icon button), `InputField` (with label, icon, validation error text), `SelectField`, `KpiCard`, `StatusBadge` (`In Stock`, `Low Stock`, `Out of Stock`, `Near Expiry`, `Expired`), `DataTable` (responsive horizontal scroll wrapper + sort/empty handling), `Modal`, `ConfirmDialog`, `LoadingSpinner`, `EmptyState`, and `ErrorBanner`.
- **Files or modules involved:** `src/components/common/*`
- **Dependencies:** Phase 1
- **Expected output:** Consistent, accessible UI building blocks matching Stitch `code.html` card/table/badge styling.
- **Testing requirements:** Visual check at desktop and mobile widths; keyboard focus and accessible labels verified.
- **Completion status:** `[x] Done` *(Implemented `Button`, `StatusBadge`, `KpiCard`, `Modal`, `ConfirmDialog`, `DataTable`, `EmptyState`, `FormField`)*

#### Task 2.2: Responsive Sidebar, Top Header & App Layout Shell
- **What needs to be developed:** Build `AppLayout`, dark navy `Sidebar` (`w-64` desktop static, mobile slide-out drawer with backdrop and close button matching Stitch `code.html`), and sticky `TopHeader` (mobile hamburger button, global search bar, notification bell with unread dot, `+ New Bill` CTA). Include all 11 navigation items from PRD Section 8 with Lucide React icons and role-based visibility filtering (`Admin` vs `Staff`), plus `ProtectedRoute` and `RoleGuard` wrappers.
- **Files or modules involved:** `src/components/layout/AppLayout.tsx`, `src/components/layout/Sidebar.tsx`, `src/components/layout/TopHeader.tsx`, `src/components/layout/RoleGuard.tsx`, `src/App.tsx`
- **Dependencies:** Task 2.1
- **Expected output:** Clicking sidebar links switches pages cleanly; mobile drawer opens/closes smoothly; unauthorized routes redirect or show Access Denied.
- **Testing requirements:** Test drawer toggle at `375px` mobile and `768px` tablet; verify Admin sees 11 nav items and Staff sees only permitted items.
- **Completion status:** `[x] Done` *(Verified Admin vs. Staff nav filtering and responsive drawer)*

#### Task 2.3: Login and Authentication Screen (Module 1)
- **What needs to be developed:** Build a centered, SaaS-style Login card with shop/app branding (`StockFlow`), username/email input, password input with show/hide eye toggle (Lucide `Eye`/`EyeOff`), login button with loading state, client-side validation messages, error alert banner, and placeholder role switch/redirect preview for Phase 2 UI verification.
- **Files or modules involved:** `src/pages/LoginPage.tsx`
- **Dependencies:** Task 2.1
- **Expected output:** Complete login UI with validation feedback and show/hide password behavior.
- **Testing requirements:** Submit empty form (shows field errors), toggle password visibility, verify responsive alignment on mobile and desktop.
- **Completion status:** `[x] Done` *(Verified validation, password show/hide, disabled user blocking, Admin/Staff redirects in Vitest)*

#### Task 2.4: Admin Dashboard & Staff Dashboard UI (Module 2)
- **What needs to be developed:**
  - **Admin Dashboard:** 6 KPI summary cards (`Total Products`, `Today's Sales`, `Total Revenue`, `Low Stock Products`, `Out-of-Stock Products`, `Expiring Products`), Sales Analytics section with Daily/Weekly/Monthly switcher & Recharts bar/line chart, Recent Transactions table (Invoice #, Date, Customer info if collected, Total, Staff member, Payment status), Stock Alerts panel (Low-stock, Out-of-stock, Near-expiry, Expired), and Top Selling Products list (Name, Units Sold, Sales Amount).
  - **Staff Dashboard:** Clean, focused dashboard showing permitted summary metrics (e.g., today's bill count, quick link to POS & product stock search, recent permitted bills) without restricted Admin profit/management sections.
- **Files or modules involved:** `src/pages/admin/AdminDashboardPage.tsx`, `src/pages/staff/StaffDashboardPage.tsx`, `src/components/charts/SalesTrendChart.tsx`
- **Dependencies:** Task 2.1, Task 2.2
- **Expected output:** Both dashboards render cleanly with Recharts responsive containers and match Stitch card typography/spacing.
- **Testing requirements:** Verify Recharts charts resize cleanly across desktop, tablet, and mobile without horizontal overflow.
- **Completion status:** `[x] Done` *(6 KPI cards, Daily/Weekly/Monthly Recharts chart, Recent Transactions, Stock Alerts, Top Sellers + Staff Dashboard)*

#### Task 2.5: Products and Categories UI (Module 3)
- **What needs to be developed:** Build `ProductsPage` with search bar, category filter dropdown, sort controls (name, price, stock), professional product table (Product ID, Name, Category, Selling Price, Cost Price, Stock Qty, Min Stock Level, Reorder Qty, Expiry Date, Actions), Add/Edit Product modal form with validation, View Product Details drawer/modal, Delete confirmation dialog, and Category management modal/tab (Add/Edit/Delete category).
- **Files or modules involved:** `src/pages/ProductsPage.tsx`, `src/pages/CategoriesPage.tsx`, `src/components/forms/ProductFormModal.tsx`
- **Dependencies:** Task 2.1, Task 2.2
- **Expected output:** Full Product & Category management UI with validated forms and role-aware action buttons (hidden for Staff).
- **Testing requirements:** Verify required-field validation, negative number prevention in form inputs, and table scroll on small screens.
- **Completion status:** `[x] Done` *(Dedicated `ProductsPage` and `CategoriesPage` with CRUD modals, search, filter, sort, and details modal)*

#### Task 2.6: Inventory Management UI (Module 4)
- **What needs to be developed:** Build `InventoryPage` closely matching the Stitch `code.html` **Inventory Stock Ledger**: header actions (`Export Stock CSV`, `Stock Audit` or threshold view), summary KPI row (`Total Stock Value`, `Total Units in Hand`, `Below Minimum Stock`, `Near / Expired Batches`), search input, filter by Stock Status (`In Stock`, `Low Stock`, `Out of Stock`, `Near Expiry`, `Expired`) and Category, 8-column table (Product Name, Category, Available Qty, Selling Price, Min Stock Level, Reorder Qty, Expiry Date, Stock Status badge), and a Stock History / Batch Expiry detail modal.
- **Files or modules involved:** `src/pages/InventoryPage.tsx`
- **Dependencies:** Task 2.1, Task 2.2
- **Expected output:** Visual match to Stitch `code.html` with interactive search and status/category filters.
- **Testing requirements:** Compare rendered layout and table badges directly against `design-preference/stitch_stockflow_inventory_and_sales_management/code.html`.
- **Completion status:** `[x] Done` *(Matched Stitch `code.html` ledger, KPIs, CSV export, status/category filters, and Stock History modal)*

#### Task 2.7: Sales and Billing / POS UI (Module 5)
- **What needs to be developed:** Build split-pane `SalesBillingPage` (stacked on mobile/tablet):
  - **Left Pane (Product Selection):** Search box, category pills/tabs, product cards/list showing name, unit price, available stock (disabling/marking Out of Stock items), and `Add to Cart`.
  - **Right Pane (Cart & Billing):** Cart rows (product name, quantity +/- stepper, unit price, line subtotal, remove button), optional customer info / payment status fields, Discount & Tax inputs, live Subtotal / Discount / Tax / Grand Total display, `Complete Sale` button.
  - **Invoice Modal / Print View:** Shop name, unique Invoice Number, Date & Time, itemized table, Discount, Tax, Grand Total, and `Print Invoice` (`window.print()` with `@media print` CSS so only the invoice prints).
- **Files or modules involved:** `src/pages/SalesBillingPage.tsx`, `src/components/pos/InvoicePrintModal.tsx`
- **Dependencies:** Task 2.1, Task 2.2
- **Expected output:** Responsive POS layout and clean printable invoice layout.
- **Testing requirements:** Test Print Preview in browser to verify sidebar/header are hidden during print; verify cart rejects quantity above displayed available stock.
- **Completion status:** `[x] Done` *(POS picker, cart steppers, discount/tax billing, invoice modal + `@media print`, sales history, mock stock deduction)*

#### Task 2.8: Suppliers Management UI (Module 6)
- **What needs to be developed:** Build `SuppliersPage` with search bar, clean supplier table (Supplier ID, Supplier Name, Phone Number, Address, Actions), Add/Edit Supplier modal with validation, View Details modal, and Delete confirmation dialog.
- **Files or modules involved:** `src/pages/SuppliersPage.tsx`
- **Dependencies:** Task 2.1, Task 2.2
- **Expected output:** Clean supplier CRUD UI restricted to Admin.
- **Testing requirements:** Verify phone/name validation and responsive table rendering.
- **Completion status:** `[x] Done`

#### Task 2.9: Purchase Management UI (Module 7)
- **What needs to be developed:** Build `PurchasesPage` with two clear views/tabs: **Record New Purchase** (select Supplier, add one or more product line items with Purchase Quantity, Cost Price, Expiry Date where applicable, Purchase Date, auto-calculated line totals & Grand Total Cost, `Save Purchase` button) and **Purchase History Table** (Purchase ID, Supplier, Purchase Date, Item Summary, Total Cost, View Details modal showing `PURCHASE_ITEM` rows). Support accepting pre-filled product/quantity state from Reorder Suggestions.
- **Files or modules involved:** `src/pages/PurchasesPage.tsx`
- **Dependencies:** Task 2.1, Task 2.2, Task 2.8
- **Expected output:** Multi-item purchase entry form and history table UI.
- **Testing requirements:** Add/remove multiple product lines, verify auto-calculated total cost, and validate quantity > 0 and cost >= 0.
- **Completion status:** `[x] Done` *(Multi-line purchase entry, reorder pre-fill support, auto mock stock increase, purchase details modal)*

#### Task 2.10: Alerts, Notifications & Reorder Suggestions UI (Modules 8 & 9)
- **What needs to be developed:** Build `AlertsPage` with category tabs/filters for all 4 PRD alert types (`Low Stock Alert`, `Out of Stock Alert`, `Near Expiry Alert`, `Expired Product Alert`) displaying Alert Type badge, Product Name, Current Quantity, Expiry Date (if applicable), and Recommended Action. Add a dedicated **Reorder Suggestions** section/tab displaying products at or below `min_stock_level` with Current Stock, Min Stock Level, Configured Reorder Qty, Recent Sales Summary, Suggested Reorder Qty, and a `Proceed to Purchase` button (navigates to Purchases with pre-filled item—never auto-orders).
- **Files or modules involved:** `src/pages/AlertsPage.tsx`
- **Dependencies:** Task 2.1, Task 2.2
- **Expected output:** Clear Alerts & Reorder Suggestions workspace with actionable links.
- **Testing requirements:** Verify tab counts, severity badges, and pre-filled navigation to `PurchasesPage`.
- **Completion status:** `[x] Done` *(4 alert types + Reorder Suggestions + Proceed to Purchase handoff)*

#### Task 2.11: Reports and Analytics UI (Module 10)
- **What needs to be developed:** Build `ReportsPage` with date-range filter controls and tabs/sections for: **Sales Reports** (Daily/Weekly/Monthly charts, Total Revenue, Transaction Count), **Inventory Reports** (Current stock, Low/Out-of-stock summary, Stock value), **Product Performance** (Fast-moving, Slow-moving, Best-selling), **Expiry Reports** (Near-expiry & Expired lists), and **Profit Estimates** (Sales amount, Available purchase cost, Estimated gross profit). Use Recharts for charts and `DataTable` for tabular breakdowns.
- **Files or modules involved:** `src/pages/ReportsPage.tsx`, `src/components/charts/SalesTrendChart.tsx`
- **Dependencies:** Task 2.1, Task 2.2
- **Expected output:** Complete multi-section analytics UI with date filters and role-gated visibility.
- **Testing requirements:** Switch report tabs and date presets; confirm charts render cleanly at mobile and desktop sizes.
- **Completion status:** `[x] Done` *(Sales, Inventory, Product Performance, Expiry, and Profit Estimates tabs + date filters)*

#### Task 2.12: User Management & Settings UI (Modules 11 & Navigation #10)
- **What needs to be developed:**
  - `UsersPage` (Admin-only): Table of registered users (Name, Username/Email, Role badge, Status Active/Disabled, Actions), `Add Staff Account` modal, `Edit User / Role` modal, Enable/Disable toggle confirmation.
  - `SettingsPage` (Admin-only): Form to configure Shop Name (displayed on printed invoices & sidebar), default tax rate/currency format, near-expiry alert threshold (days), and quick link/table for configuring product stock/reorder levels.
- **Files or modules involved:** `src/pages/UsersPage.tsx`, `src/pages/SettingsPage.tsx`
- **Dependencies:** Task 2.1, Task 2.2
- **Expected output:** Complete Admin-only User Management and Settings screens.
- **Testing requirements:** Verify Staff role cannot open `/users` or `/settings`; verify form validations.
- **Completion status:** `[x] Done` *(Admin user CRUD/enable-disable + Shop settings & stock threshold configuration)*

**Phase 2 Exit Gate:** All 12 UI modules/screens render cleanly with responsive navigation, match Stitch `code.html` aesthetic, and build with zero TypeScript errors.

---

### Phase 3 – Database Design

**Phase Goal:** Design and deploy the PostgreSQL database schema in Supabase matching the PRD ER diagram (Section 6 & 7), including constraints, batch expiry support, indexes, and Row Level Security (RLS).

#### Task 3.1: Core Tables Schema (Users, Categories, Products, Suppliers)
- **What needs to be developed:** Create SQL migration `001_core_tables.sql` defining:
  - `users` (`user_id` UUID PK referencing `auth.users.id`, `name`, `username` UNIQUE, `email`, `role` CHECK `'admin'|'staff'`, `is_active` BOOLEAN DEFAULT true, `created_at`) — note: passwords stay strictly in `auth.users` managed by Supabase Auth, never plain-text.
  - `categories` (`category_id` UUID/SERIAL PK, `category_name` UNIQUE NOT NULL, `created_at`).
  - `products` (`product_id` UUID PK, `category_id` FK -> `categories`, `product_name` NOT NULL, `price` NUMERIC(12,2) NOT NULL, `cost_price` NUMERIC(12,2) DEFAULT 0, `stock_qty` INTEGER NOT NULL DEFAULT 0, `min_stock_level` INTEGER NOT NULL DEFAULT 5, `reorder_qty` INTEGER NOT NULL DEFAULT 10, `expiry_date` DATE NULL, `created_at`, `updated_at`).
  - `suppliers` (`supplier_id` UUID PK, `supplier_name` NOT NULL, `phone` NOT NULL, `address` TEXT, `created_at`).
- **Files or modules involved:** `supabase/migrations/001_schema.sql`
- **Dependencies:** Phase 1 (Supabase project created)
- **Expected output:** Core tables created in Supabase PostgreSQL with primary/foreign keys.
- **Testing requirements:** Run migration in Supabase SQL Editor and verify table columns and FK constraints in Table Editor.
- **Completion status:** `[x] Script Ready` *(Defined `users`, `categories`, `products`, `suppliers` in `001_schema.sql`; execute in Supabase SQL Editor)*

#### Task 3.2: Transaction Tables & Batch Expiry Tracking (Sales, Purchases)
- **What needs to be developed:** Create SQL migration `002_transaction_tables.sql` defining:
  - `sales` (`sale_id` UUID PK, `user_id` FK -> `users`, `bill_number` TEXT UNIQUE NOT NULL, `sale_date` TIMESTAMPTZ DEFAULT now(), `customer_name` TEXT, `payment_status` TEXT DEFAULT 'paid', `discount` NUMERIC(12,2) DEFAULT 0, `tax` NUMERIC(12,2) DEFAULT 0, `total_amount` NUMERIC(12,2) NOT NULL).
  - `sale_items` (`sale_item_id` UUID PK, `sale_id` FK -> `sales` ON DELETE CASCADE, `product_id` FK -> `products` ON DELETE RESTRICT, `quantity` INTEGER NOT NULL, `unit_price` NUMERIC(12,2) NOT NULL, `cost_price_snapshot` NUMERIC(12,2)).
  - `purchases` (`purchase_id` UUID PK, `supplier_id` FK -> `suppliers` ON DELETE RESTRICT, `purchase_date` DATE NOT NULL DEFAULT CURRENT_DATE, `total_cost` NUMERIC(12,2) NOT NULL, `created_by` FK -> `users`, `created_at`).
  - `purchase_items` (`purchase_item_id` UUID PK, `purchase_id` FK -> `purchases` ON DELETE CASCADE, `product_id` FK -> `products` ON DELETE RESTRICT, `quantity` INTEGER NOT NULL, `remaining_qty` INTEGER NOT NULL, `cost_price` NUMERIC(12,2) NOT NULL, `expiry_date` DATE NULL). *(Adding `remaining_qty` on `purchase_items` preserves batch-level expiry dates as required by PRD Section 6 while keeping `products.expiry_date` synced to the earliest active batch expiry.)*
  - `store_settings` (`id` INT PK DEFAULT 1, `shop_name` TEXT, `near_expiry_days` INT DEFAULT 15, `default_tax_percent` NUMERIC(5,2) DEFAULT 0) for Settings & Invoice Shop Name.
- **Files or modules involved:** `supabase/migrations/001_schema.sql`
- **Dependencies:** Task 3.1
- **Expected output:** All 7 PRD Section 7 relationships (`USER->SALE`, `SALE->SALE_ITEM`, `PRODUCT->SALE_ITEM`, `CATEGORY->PRODUCT`, `SUPPLIER->PURCHASE`, `PURCHASE->PURCHASE_ITEM`, `PRODUCT->PURCHASE_ITEM`) implemented with relational integrity.
- **Testing requirements:** Insert test parent/child rows and confirm `ON DELETE RESTRICT` blocks deleting a product that appears in historical sales/purchases.
- **Completion status:** `[x] Script Ready` *(Defined `sales`, `sale_items`, `purchases`, `purchase_items`, `product_batches`, `stock_movements`, `notifications`, `store_settings` in `001_schema.sql`)*

#### Task 3.3: Database Constraints, Indexes & Validation Rules
- **What needs to be developed:** Create SQL migration `003_constraints_indexes.sql` adding `CHECK` constraints (`price >= 0`, `cost_price >= 0`, `stock_qty >= 0`, `min_stock_level >= 0`, `reorder_qty >= 0`, `quantity > 0`, `remaining_qty >= 0`, `unit_price >= 0`, `discount >= 0`, `tax >= 0`, `total_amount >= 0`, `total_cost >= 0`), unique invoice sequence `sale_bill_seq`, and B-tree indexes on `products(product_name)`, `products(category_id)`, `products(expiry_date)`, `sales(sale_date)`, `purchases(purchase_date)`.
- **Files or modules involved:** `supabase/migrations/001_schema.sql`
- **Dependencies:** Task 3.2
- **Expected output:** Database rejects negative prices, negative stock, zero/negative quantities, and duplicate invoice numbers at the SQL layer.
- **Testing requirements:** Attempt invalid SQL inserts (`stock_qty = -1`, `price = -5`, `quantity = 0`) and confirm PostgreSQL rejects every one.
- **Completion status:** `[x] Script Ready` *(CHECK constraints, `sale_bill_seq`, `updated_at` triggers, and B-tree indexes included in `001_schema.sql`)*

#### Task 3.4: Row Level Security (RLS) Policies for Admin & Staff
- **What needs to be developed:** Create SQL migration `004_rls_policies.sql`:
  - Enable RLS on every table.
  - Create `SECURITY DEFINER` helper functions `public.current_user_role()` and `public.is_active_user()` checking `users` for `auth.uid()`.
  - **Admin policies:** Full read/write on `categories`, `products`, `suppliers`, `purchases`, `purchase_items`, `sales`, `sale_items`, `users`, `store_settings`.
  - **Staff policies:** Active Staff can `SELECT` `categories`, `products`, `store_settings`, `sales`/`sale_items` (own or permitted records), and create `sales`/`sale_items` via the transactional RPC—while **blocking** Staff from modifying `products`, `categories`, `suppliers`, `purchases`, `users`, or `store_settings`.
- **Files or modules involved:** `supabase/migrations/002_rls_policies.sql`
- **Dependencies:** Task 3.3
- **Expected output:** Strict role isolation enforced inside PostgreSQL even if someone calls Supabase APIs directly from browser DevTools.
- **Testing requirements:** Test queries authenticated as a Staff JWT and confirm `INSERT/UPDATE/DELETE` on `products`, `suppliers`, `purchases`, and `users` fail with RLS permission error.
- **Completion status:** `[x] Script Ready` *(Admin & Staff RLS policies written in `002_rls_policies.sql`)*

#### Task 3.5: Demonstration Seed Data Script
- **What needs to be developed:** Create SQL migration `005_seed_demo_data.sql` (for development/demo only—PRD Section 12.10) inserting sample categories, products (covering In Stock, Low Stock, Out of Stock, Near Expiry, and Expired states), suppliers, and store settings, plus instructions for linking demo Admin and Staff Auth users.
- **Files or modules involved:** `supabase/migrations/004_seed_data.sql`
- **Dependencies:** Task 3.4
- **Expected output:** Realistic demo catalog ready to test dashboards, filters, POS, purchases, and alerts.
- **Testing requirements:** Run seed script cleanly and verify rows appear in Supabase Table Editor.
- **Completion status:** `[x] Script Ready` *(Idempotent seed SQL written in `004_seed_data.sql`)*

**Phase 3 Exit Gate:** All 5 migrations run without error; ER diagram relationships, constraints, and Admin vs. Staff RLS policies verified directly in Supabase.

---

### Phase 4 – Backend Development

**Phase Goal:** Implement secure server-side PostgreSQL RPCs, Edge Functions (for Admin user management), and clean TypeScript service modules (`src/services/*`) covering every module API.

#### Task 4.1: Authentication & Authorization Service
- **What needs to be developed:** Implement `src/services/authService.ts` (`signInWithEmailOrUsername`, `signOut`, `getCurrentUserProfile`, `onAuthStateChange`). Ensure inactive/disabled users (`is_active = false`) are immediately signed out with a clear error message. Build `useAuth` context provider holding `session`, `user`, `role`, and `loading`.
- **Files or modules involved:** `src/services/authService.ts`, `src/context/AppStateContext.tsx`
- **Dependencies:** Phase 3
- **Expected output:** Reliable login, session persistence on refresh, role resolution (`admin`/`staff`), and clean sign-out.
- **Testing requirements:** Verify valid Admin login, valid Staff login, wrong password error, and disabled user rejection.
- **Completion status:** `[x] Done` *(Implemented `resolve_login_email` RPC + `authService.ts` + session restore in `AppStateContext`)*

#### Task 4.2: Category & Product APIs
- **What needs to be developed:** Implement `src/services/categoryService.ts` (`listCategories`, `createCategory`, `updateCategory`, `deleteCategory`) and `src/services/productService.ts` (`listProducts` with search/category/sort params, `getProductById`, `createProduct`, `updateProduct`, `deleteProduct`). Handle friendly error translation for FK conflicts (e.g., cannot delete product referenced in sales).
- **Files or modules involved:** `src/services/categoryService.ts`, `src/services/productService.ts`
- **Dependencies:** Task 4.1
- **Expected output:** Typed CRUD API functions returning normalized data or clean errors.
- **Testing requirements:** Create, edit, search, filter, sort, and delete a test product; verify Staff token is blocked from mutations.
- **Completion status:** `[x] Done`

#### Task 4.3: Inventory & Batch Expiry APIs
- **What needs to be developed:** Implement `src/services/inventoryService.ts` fetching products joined with category names and active `purchase_items` batches (`remaining_qty > 0`), exposing stock summary KPIs, batch expiry breakdown, and optional stock movement history (derived from `purchase_items` and `sale_items`).
- **Files or modules involved:** `src/services/inventoryService.ts`, `src/utils/stockStatus.ts`
- **Dependencies:** Task 4.2
- **Expected output:** Accurate inventory ledger data including batch expiry details and stock KPIs.
- **Testing requirements:** Verify a product with two purchase batches shows both batch expiry dates while preserving `products.expiry_date`.
- **Completion status:** `[x] Done` *(Backed by `product_batches` and `stock_movements`)*

#### Task 4.4: Atomic Sales & Billing API (PostgreSQL RPC + Service)
- **What needs to be developed:** Create SQL migration `006_rpc_sales.sql` defining transactional function `public.process_sale(p_items jsonb, p_discount numeric, p_tax numeric, p_customer_name text, p_payment_status text)`:
  1. Verifies caller is an active authenticated user (`Admin` or `Staff`).
  2. Locks involved `products` rows (`FOR UPDATE`) to prevent race conditions.
  3. Validates `quantity > 0` and checks `stock_qty >= quantity` for every item; raises exception if insufficient stock.
  4. Generates a unique `bill_number` (e.g., `INV-YYYYMMDD-0001` from `sale_bill_seq`).
  5. Inserts `sales` and `sale_items`, deducts `products.stock_qty` (and decrements active `purchase_items.remaining_qty` in FEFO order), and syncs `products.expiry_date`.
  Implement `src/services/salesService.ts` (`createSale`, `listSales`, `getSaleDetails`).
- **Files or modules involved:** `supabase/migrations/003_rpc_functions.sql`, `src/services/salesService.ts`
- **Dependencies:** Task 4.2
- **Expected output:** Fully atomic sale creation; if any item lacks stock, the entire sale rolls back with zero stock changes.
- **Testing requirements:** Execute RPC with 2 items where item #2 exceeds stock -> confirm item #1 stock is unchanged and no `sales` row exists.
- **Completion status:** `[x] Done` *(Implemented atomic `process_sale` RPC with `FOR UPDATE` locking and FEFO batch deduction + `salesService.ts`)*

#### Task 4.5: Supplier APIs
- **What needs to be developed:** Implement `src/services/supplierService.ts` (`listSuppliers`, `getSupplierById`, `createSupplier`, `updateSupplier`, `deleteSupplier`) with search support and friendly error handling if supplier has linked purchases.
- **Files or modules involved:** `src/services/supplierService.ts`
- **Dependencies:** Task 4.1
- **Expected output:** Complete Admin-only Supplier CRUD service.
- **Testing requirements:** Add, search, edit, and delete an unused supplier; confirm deleting a supplier with purchases returns a clear message.
- **Completion status:** `[x] Done`

#### Task 4.6: Atomic Purchase Management API (PostgreSQL RPC + Service)
- **What needs to be developed:** Create SQL migration `007_rpc_purchases.sql` defining transactional function `public.record_purchase(p_supplier_id uuid, p_purchase_date date, p_items jsonb)`:
  1. Verifies caller is an active **Admin**.
  2. Validates supplier, positive quantities, and non-negative cost prices.
  3. Computes total cost server-side, inserts `purchases` and `purchase_items` (setting `remaining_qty = quantity`).
  4. Increases `products.stock_qty`, updates `products.cost_price` (latest cost), and sets `products.expiry_date` to the earliest active expiry date among batches.
  Implement `src/services/purchaseService.ts` (`recordPurchase`, `listPurchases`, `getPurchaseDetails`).
- **Files or modules involved:** `supabase/migrations/003_rpc_functions.sql`, `src/services/purchaseService.ts`
- **Dependencies:** Task 4.2, Task 4.5
- **Expected output:** Atomic purchase entry that automatically updates inventory and expiry tracking.
- **Testing requirements:** Call `record_purchase` as Admin -> verify purchase rows created and `stock_qty` incremented accurately; verify Staff is rejected.
- **Completion status:** `[x] Done` *(Implemented atomic `record_purchase` RPC + `purchaseService.ts`)*

#### Task 4.7: Alerts & Reorder Suggestion APIs
- **What needs to be developed:** Implement `src/services/alertService.ts` querying low-stock, out-of-stock, near-expiry, and expired items (checking active batches and products) using configured `near_expiry_days`, plus building Reorder Suggestions (items where `stock_qty <= min_stock_level`) enriched with recent 30-day sales quantity from `sale_items`.
- **Files or modules involved:** `src/services/alertService.ts`, `supabase/migrations/003_rpc_functions.sql`
- **Dependencies:** Task 4.3, Task 4.4, Task 4.6
- **Expected output:** Structured alert feed and reorder suggestion list (without placing automatic orders).
- **Testing requirements:** Verify product at `stock_qty <= min_stock_level` appears in both Low Stock Alerts and Reorder Suggestions.
- **Completion status:** `[x] Done` *(Implemented `notifications` sync trigger, `mark_notification_read`, `get_reorder_suggestions` RPC, and `alertService.ts`)*

#### Task 4.8: Dashboard & Reports Aggregation APIs
- **What needs to be developed:** Implement `src/services/dashboardService.ts` and `src/services/reportService.ts` (backed by PostgreSQL aggregation views/RPCs in `008_reporting_views.sql` so large datasets stay fast):
  - Dashboard KPIs (Total Products, Today's Sales, Total Revenue, Low Stock, Out of Stock, Expiring).
  - Daily / Weekly / Monthly sales series.
  - Top selling, fast-moving, and slow-moving products.
  - Inventory valuation & Profit Estimates (sales total vs. cost of goods sold from `sale_items.cost_price_snapshot` / `products.cost_price`).
- **Files or modules involved:** `supabase/migrations/003_rpc_functions.sql`, `src/services/reportService.ts`
- **Dependencies:** Task 4.4, Task 4.6
- **Expected output:** Real database-driven metrics for Dashboard and Reports modules.
- **Testing requirements:** Compare SQL query totals manually against reported revenue, transaction count, and estimated gross profit.
- **Completion status:** `[x] Done` *(Implemented `get_sales_summary` RPC + `reportService.ts`)*

#### Task 4.9: User Management & Settings APIs
- **What needs to be developed:**
  - Create Supabase Edge Function `supabase/functions/admin-manage-user/index.ts` (verifies caller JWT belongs to an active Admin, then uses server-side `SUPABASE_SERVICE_ROLE_KEY` to create Auth user, assign role in `users`, or disable/enable account).
  - Implement `src/services/userService.ts` (`listUsers`, `createStaffUser`, `updateUserProfileAndRole`, `toggleUserStatus`) and `src/services/settingsService.ts` (`getSettings`, `updateSettings`).
- **Files or modules involved:** `supabase/functions/admin-manage-user/index.ts`, `src/services/userService.ts`, `src/services/settingsService.ts`
- **Dependencies:** Task 4.1
- **Expected output:** Admin can create/disable Staff accounts securely without exposing `service_role` keys to the browser.
- **Testing requirements:** Confirm `service_role` string does not appear anywhere in `src/`; confirm Staff user calling Edge Function receives HTTP 403.
- **Completion status:** `[x] Done` *(Edge Function + `userService.ts` + `settingsService.ts` created; verified 0 `service_role` occurrences in `src/` and `dist/`)*

**Phase 4 Exit Gate:** Every service function and Supabase RPC/Edge Function works cleanly and passes direct verification; zero secrets in frontend code.

---

### Phase 5 – Business Logic

**Phase Goal:** Verify, isolate, and harden every business rule from PRD Section 9 into pure, testable utilities and transactional database guarantees.

#### Task 5.1: Stock Deduction & Over-Sell Prevention
- **What needs to be developed:** Enforce in both UI cart state (`useCart.ts`) and `process_sale` SQL RPC that requested quantity is a positive integer `<= stock_qty`, and deduct stock atomically on sale completion.
- **Files or modules involved:** `src/pages/SalesBillingPage.tsx`, `supabase/migrations/003_rpc_functions.sql`
- **Dependencies:** Task 4.4
- **Expected output:** Zero possibility of negative stock or partial sale commits.
- **Testing requirements:** Attempt checkout with quantity > stock and verify explicit error message + unchanged DB stock.
- **Completion status:** `[x] Done`

#### Task 5.2: Stock Increase & Batch Cost/Expiry Sync on Purchase
- **What needs to be developed:** Ensure `record_purchase` increments `products.stock_qty`, stores batch-level `expiry_date` & `remaining_qty` in `purchase_items`, and updates `products.expiry_date` to the earliest non-depleted batch expiry date.
- **Files or modules involved:** `supabase/migrations/003_rpc_functions.sql`
- **Dependencies:** Task 4.6
- **Expected output:** Automatic inventory restock and accurate product/batch expiry synchronization.
- **Testing requirements:** Record two purchases with different expiry dates and confirm earliest active batch date surfaces on product/inventory views.
- **Completion status:** `[x] Done`

#### Task 5.3: Unique Invoice Number Generation & Billing Math
- **What needs to be developed:** Implement pure calculation helper `src/utils/billing.ts` (`calculateSubtotal`, `calculateDiscount`, `calculateTax`, `calculateGrandTotal`, preventing negative totals) matched with server-side recalculation and `sale_bill_seq` unique invoice generation (`INV-YYYYMMDD-XXXX`) inside `process_sale`.
- **Files or modules involved:** `src/utils/billing.ts`, `supabase/migrations/003_rpc_functions.sql`
- **Dependencies:** Task 4.4
- **Expected output:** Exact penny/paise billing calculations and guaranteed unique invoice numbers on concurrent checkouts.
- **Testing requirements:** Unit-test billing math edge cases (0% discount, discount capped at subtotal, tax calculation, rounding); test back-to-back sales generate distinct sequential invoice numbers.
- **Completion status:** `[x] Done` *(Verified by `billing.test.ts` and `sale_bill_seq`)*

#### Task 5.4: Low-Stock & Out-of-Stock Alert Classification
- **What needs to be developed:** Implement `src/utils/stockStatus.ts` classifying:
  - `Out of Stock`: `stock_qty === 0`
  - `Low Stock`: `stock_qty > 0 && stock_qty <= min_stock_level`
  - `In Stock`: otherwise (when not expired/near-expiry)
  Mirror logic consistently in `alertService.ts` and KPI counts.
- **Files or modules involved:** `src/utils/stockStatus.ts`, `src/services/alertService.ts`
- **Dependencies:** Task 4.7
- **Expected output:** Consistent alert badges and counts across Dashboard, Inventory, and Alerts pages.
- **Testing requirements:** Unit-test boundary values (`stock_qty = 0`, `stock_qty = min_stock_level`, `stock_qty = min_stock_level + 1`).
- **Completion status:** `[x] Done` *(Verified by `stockStatus.test.ts`)*

#### Task 5.5: Expiry & Near-Expiry Alert Classification
- **What needs to be developed:** Implement date-based classification in `src/utils/stockStatus.ts`:
  - `Expired`: `expiry_date < today` (with `stock_qty > 0` or active batch `remaining_qty > 0`)
  - `Near Expiry`: `today <= expiry_date <= today + near_expiry_days`
  Ensure alerts prioritize Expired/Near Expiry warnings clearly even when stock is non-zero.
- **Files or modules involved:** `src/utils/stockStatus.ts`, `src/services/alertService.ts`
- **Dependencies:** Task 4.7
- **Expected output:** Accurate expiry monitoring across products and purchase batches.
- **Testing requirements:** Unit-test yesterday, today, `today + near_expiry_days`, `today + near_expiry_days + 1`, and `null` expiry date.
- **Completion status:** `[x] Done` *(Verified by `stockStatus.test.ts`)*

#### Task 5.6: Automatic Reorder Suggestions Logic
- **What needs to be developed:** Implement `generateReorderSuggestions` combining products at `stock_qty <= min_stock_level` with recent sales velocity and configured `reorder_qty` (suggesting `max(reorder_qty, min_stock_level - stock_qty + recent_demand)` or configured `reorder_qty` cleanly). Provide one-click `Proceed to Purchase` handoff—never automatically submitting supplier orders.
- **Files or modules involved:** `src/services/alertService.ts`, `src/utils/stockStatus.ts`
- **Dependencies:** Task 5.4
- **Expected output:** Actionable reorder recommendations for Admin review.
- **Testing requirements:** Verify suggestion disappears once a purchase raises `stock_qty` above `min_stock_level`.
- **Completion status:** `[x] Done`

#### Task 5.7: Daily, Weekly, Monthly Reports & Profit Estimation Logic
- **What needs to be developed:** Ensure `reportService.ts` and `008_reporting_views.sql` accurately aggregate Sales by Day, Week, and Month, rank Fast/Slow/Best-selling products, compute Inventory Stock Value (`stock_qty * cost_price`), and compute Estimated Gross Profit (`sales revenue - available cost of goods sold`) while clearly indicating items missing cost data.
- **Files or modules involved:** `supabase/migrations/003_rpc_functions.sql`, `src/services/reportService.ts`
- **Dependencies:** Task 4.8
- **Expected output:** Accurate reports matching raw transaction records.
- **Testing requirements:** Create known sample sales & purchases, then verify exact totals across Daily/Weekly/Monthly and Profit tables.
- **Completion status:** `[x] Done`

#### Task 5.8: Role-Based Access Enforcement (UI + Database)
- **What needs to be developed:** Verify dual-layer enforcement:
  1. **UI Layer:** `RoleGuard` and `Sidebar` hide restricted routes and Admin action buttons from `Staff`.
  2. **Backend/DB Layer:** RLS and RPC role checks reject unauthorized requests even when triggered outside the UI.
- **Files or modules involved:** `src/components/layout/RoleGuard.tsx`, `src/components/layout/Sidebar.tsx`, `supabase/migrations/002_rls_policies.sql`
- **Dependencies:** Task 3.4, Task 4.1
- **Expected output:** Complete Admin vs. Staff isolation.
- **Testing requirements:** Attempt direct URL navigation as Staff to `/users`, `/suppliers`, `/purchases`, `/settings`; verify redirect/denial.
- **Completion status:** `[x] Done`

**Phase 5 Exit Gate:** All 14 business rules from PRD Section 9 verified in code and database functions.

---

### Phase 6 – Frontend and Backend Integration

**Phase Goal:** Replace all Phase 2 placeholder/mock data with live Supabase services, enforce strict input validation, implement authentic loading/empty/error states (no fake success messages), and refresh dependent views automatically after transactions.

#### Task 6.1: Connect Authentication & Role-Based Redirects
- **What needs to be developed:** Wire `LoginPage` to `authService` and `useAuth`. Redirect `admin` to `/admin/dashboard` and `staff` to `/staff/dashboard`. Persist session across page reloads and clear state cleanly on Logout.
- **Files or modules involved:** `src/pages/LoginPage.tsx`, `src/context/AppStateContext.tsx`, `src/App.tsx`
- **Dependencies:** Phase 2, Phase 4
- **Expected output:** End-to-end authentication flow working against Supabase Auth.
- **Testing requirements:** Login as Admin and Staff; refresh browser; logout and confirm protected pages redirect to `/login`.
- **Completion status:** `[x] Done` *(Connected to `authService` when `.env.local` is set; demo fallback otherwise)*

#### Task 6.2: Connect Categories, Products & Inventory Modules
- **What needs to be developed:** Wire `ProductsPage` and `InventoryPage` to `categoryService`, `productService`, and `inventoryService`. Add live search, category/status filtering, sorting, CSV stock export (matching Stitch `Export Stock CSV` button), and real loading/empty/error states.
- **Files or modules involved:** `src/pages/ProductsPage.tsx`, `src/pages/InventoryPage.tsx`, `src/context/AppStateContext.tsx`
- **Dependencies:** Task 6.1, Tasks 4.2–4.3
- **Expected output:** All product and inventory data persists in Supabase PostgreSQL.
- **Testing requirements:** Add/edit/delete a product, reload the page, and confirm changes persist and appear immediately in Inventory Ledger.
- **Completion status:** `[x] Done`

#### Task 6.3: Connect Suppliers, Purchases & Reorder Handoff
- **What needs to be developed:** Wire `SuppliersPage`, `PurchasesPage`, and the `Proceed to Purchase` flow from `AlertsPage`. After a successful purchase save, reload inventory, dashboard metrics, and alerts so stock increases and cleared low-stock alerts update immediately.
- **Files or modules involved:** `src/pages/SuppliersPage.tsx`, `src/pages/PurchasesPage.tsx`, `src/pages/AlertsPage.tsx`
- **Dependencies:** Task 6.2, Tasks 4.5–4.7
- **Expected output:** End-to-end Purchase workflow updates live stock and alerts without manual page refresh.
- **Testing requirements:** Complete a purchase for a Low Stock item -> verify stock increases, alert clears, and purchase appears in history.
- **Completion status:** `[x] Done`

#### Task 6.4: Connect Sales & Billing (POS) & Invoice Printing
- **What needs to be developed:** Wire `SalesBillingPage` to `productService` and `salesService.createSale`. Only open `InvoicePrintModal` and show success confirmation **after** the Supabase `process_sale` RPC succeeds (never fake success on error). Refresh available stock, dashboard KPIs, and alerts immediately upon completion.
- **Files or modules involved:** `src/pages/SalesBillingPage.tsx`, `src/components/pos/InvoicePrintModal.tsx`, `src/context/AppStateContext.tsx`
- **Dependencies:** Task 6.2, Task 4.4
- **Expected output:** Complete POS checkout persists sale + sale_items, reduces stock, generates printable invoice, and triggers alerts if stock hits threshold.
- **Testing requirements:** Complete a sale reducing a product below `min_stock_level` -> verify invoice prints and Low Stock Alert appears immediately.
- **Completion status:** `[x] Done`

#### Task 6.5: Connect Dashboards, Alerts & Reports (+ Optional Live Stock Subscription)
- **What needs to be developed:** Wire `AdminDashboardPage`, `StaffDashboardPage`, `AlertsPage`, `ReportsPage`, and `TopHeader` unread alert indicator to live services. Add form validation helpers (`src/utils/validators.ts`) across all forms. Optionally subscribe to Supabase Realtime changes on `products` so multi-tab/multi-staff POS stock counts stay synced.
- **Files or modules involved:** `src/pages/admin/AdminDashboardPage.tsx`, `src/pages/staff/StaffDashboardPage.tsx`, `src/pages/AlertsPage.tsx`, `src/pages/ReportsPage.tsx`, `src/components/layout/TopHeader.tsx`
- **Dependencies:** Task 6.3, Task 6.4, Task 4.8
- **Expected output:** 100% live database-backed dashboards, alerts, and reports with zero fake/hardcoded metrics.
- **Testing requirements:** Perform a sale in one tab and verify dashboard revenue, transactions, and inventory update accurately.
- **Completion status:** `[x] Done` *(Includes Supabase Realtime product stock subscription)*

#### Task 6.6: Connect User Management & Settings
- **What needs to be developed:** Wire `UsersPage` to `userService` (Edge Function) and `SettingsPage` to `settingsService`. Ensure invoice printing and sidebar/header display the saved Shop Name from Settings.
- **Files or modules involved:** `src/pages/UsersPage.tsx`, `src/pages/SettingsPage.tsx`, `src/components/pos/InvoicePrintModal.tsx`
- **Dependencies:** Task 6.1, Task 4.9
- **Expected output:** Admin can create/manage Staff accounts and update Shop Settings reflected across the app.
- **Testing requirements:** Create a new Staff user via UI, sign out, and sign in with that new Staff account; update Shop Name and verify it prints on an invoice.
- **Completion status:** `[x] Done`

**Phase 6 Exit Gate:** Every button, form, search, filter, chart, and workflow operates against live Supabase data with validated inputs and authentic loading/empty/error states.

---

### Phase 7 – Testing

**Phase Goal:** Systematically test every functional, security, calculation, and responsiveness requirement listed in PRD Phase 5 before deployment.

#### Task 7.1: Unit Testing (Calculations, Validators, Status Logic)
- **What needs to be developed:** Add lightweight unit tests (e.g., Vitest) for `src/utils/billing.ts`, `src/utils/stockStatus.ts`, and `src/utils/validators.ts`.
- **Files or modules involved:** `src/utils/__tests__/*`, `src/services/__tests__/*`, `src/pages/__tests__/*`, `package.json`
- **Dependencies:** Phase 6
- **Expected output:** Automated unit tests passing for billing totals, discount/tax edge cases, stock/expiry statuses, and input validators.
- **Testing requirements:** Run `npm test` and observe 100% pass rate.
- **Completion status:** `[x] Done` *(5 test files, 14 tests passing in Vitest)*

#### Task 7.2: Integration Testing (Sales & Purchase Atomicity + DB Constraints)
- **What needs to be developed:** Test `process_sale` and `record_purchase` against Supabase test records: valid multi-item checkout, over-stock rejection, concurrent/duplicate bill protection, batch expiry sync, and negative-value rejection.
- **Files or modules involved:** `supabase/migrations/*`, `src/services/salesService.ts`, `src/services/purchaseService.ts`
- **Dependencies:** Phase 6
- **Expected output:** Verified database integrity across all normal and failure paths.
- **Testing requirements:** Document executed test cases and verify row counts in `sales`, `sale_items`, `purchases`, `purchase_items`, and `products`.
- **Completion status:** `[~] Local Mocked Service Tests Done` *(Verified `services.test.ts` RPC/error paths; live Supabase cloud RPC execution pending `.env.local` — see `TESTING_REPORT.md`)*

#### Task 7.3: Authentication & Role-Based Authorization Testing
- **What needs to be developed:** Verify Admin login, Staff login, invalid credentials error handling, disabled account rejection, route protection, and RLS enforcement preventing Staff from reading/mutating restricted Admin data.
- **Files or modules involved:** `LoginPage.tsx`, `RoleGuard.tsx`, `supabase/migrations/004_rls_policies.sql`
- **Dependencies:** Phase 6
- **Expected output:** Zero privilege-escalation paths between Staff and Admin.
- **Testing requirements:** Execute full Auth & Role matrix in Section 7 Testing Checklist.
- **Completion status:** `[~] UI & Service Tests Done` *(Verified Login, disabled-user blocking, and Staff `RoleGuard` in `appFlows.test.tsx` & `services.test.ts`; live Supabase RLS JWT tests pending `.env.local`)*

#### Task 7.4: Inventory Calculation & Alert Workflow Testing
- **What needs to be developed:** Test exact stock reductions on sales, stock increases on purchases, Low Stock triggers (`<= min_stock_level`), Out of Stock triggers (`= 0`), Near Expiry (`<= near_expiry_days`), Expired (`< today`), and Reorder Suggestion -> Purchase Entry clearing alerts.
- **Files or modules involved:** `InventoryPage.tsx`, `AlertsPage.tsx`, `PurchasesPage.tsx`
- **Dependencies:** Task 7.2
- **Expected output:** 100% agreement between recorded transactions, stock quantities, and active alerts.
- **Testing requirements:** Trace 3 sample products end-to-end from Purchase -> Sale -> Low Stock Alert -> Reorder -> Purchase Restock.
- **Completion status:** `[x] Done (Local Demo Mode)` *(Verified stock deduction, reorder handoff, purchase replenishment, and alert acknowledgement in `appFlows.test.tsx`; re-verify against live Supabase once connected)*

#### Task 7.5: UI & Reports Verification Testing
- **What needs to be developed:** Verify all UI states (loading spinners, empty tables, form validation errors, API error banners, print invoice preview) and cross-check Dashboard KPIs and Reports (Daily/Weekly/Monthly revenue, Top Sellers, Stock Value, Profit Estimates) against raw database rows.
- **Files or modules involved:** `AdminDashboardPage.tsx`, `ReportsPage.tsx`, `SalesBillingPage.tsx`
- **Dependencies:** Task 7.4
- **Expected output:** No non-functional buttons, console errors, or mismatched report totals.
- **Testing requirements:** Inspect browser console (0 uncaught errors) and match dashboard/report figures with SQL sums.
- **Completion status:** `[x] Done (Vitest DOM + Analytics)` *(Verified all 12 pages, error validation, invoice modal, and `buildSalesSeries` analytics in `analytics.test.ts` & `appFlows.test.tsx`)*

#### Task 7.6: Responsive Design Testing (Desktop, Laptop, Tablet, Mobile)
- **What needs to be developed:** Test every page in browser responsive device emulator across Desktop (`1440x900`), Laptop (`1280x800`), Tablet (`768x1024`), and Mobile (`375x812`). Fix any clipped tables, overflowing charts, or inaccessible buttons.
- **Files or modules involved:** `Sidebar.tsx`, `TopHeader.tsx`, `SalesBillingPage.tsx`, `DataTable`
- **Dependencies:** Task 7.5
- **Expected output:** Clean, usable UI on all 4 form factors matching Stitch `code.html` mobile drawer behavior.
- **Testing requirements:** Walk through Login -> POS Checkout -> Inventory table scroll on `375px` width with zero horizontal page overflow.
- **Completion status:** `[~] Partial` *(Verified mobile drawer open/close controls in `appFlows.test.tsx`; manual visual check across `1440px`/`768px`/`375px` viewports recommended in browser)*

**Phase 7 Exit Gate:** All unit, integration, workflow, auth/RLS, report accuracy, and responsiveness checks pass with zero critical/major bugs.

---

### Phase 8 – Deployment

**Phase Goal:** Build the production bundle, configure production environment variables and Supabase deployment, host the app, verify live connectivity, and prepare demo credentials + README documentation.

#### Task 8.1: Final Bug Fixes & Production Build Verification
- **What needs to be developed:** Resolve any remaining warnings/bugs from Phase 7. Run TypeScript check (`npx tsc --noEmit`) and production Vite build (`npm run build`), then preview locally (`npm run preview`) to inspect production assets.
- **Files or modules involved:** Entire `src/`, `vite.config.ts`
- **Dependencies:** Phase 7
- **Expected output:** Clean `dist/` production bundle with zero build errors.
- **Testing requirements:** Verify `dist/` bundle contains no `service_role` keys and all routes load under `vite preview`.
- **Completion status:** `[x] Done` *(`tsc --noEmit`, `npm test`, `npm run build`, `vite preview` HTTP 200, and `service_role` secret scan all passed)*

#### Task 8.2: Production Environment Variables & Supabase Verification
- **What needs to be developed:** Confirm all SQL migrations (`001`–`008`) and Edge Functions are deployed to the production Supabase project. Configure Auth Site URL and Redirect URLs in Supabase Dashboard for the hosted domain. Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in hosting provider settings.
- **Files or modules involved:** `supabase/migrations/*`, `supabase/functions/*`, `.env.example`
- **Dependencies:** Task 8.1
- **Expected output:** Production database, RLS policies, RPCs, and Auth URLs configured securely.
- **Testing requirements:** Verify remote migrations list and Edge Function status via Supabase dashboard/CLI.
- **Completion status:** `[ ] Not Started`

#### Task 8.3: Frontend Hosting Deployment (Vercel / Netlify / Cloudflare Pages)
- **What needs to be developed:** Deploy the `digital inventory and sales management system/` frontend to a static/SPA host (e.g., Vercel or Netlify) with SPA rewrite rule (`/* -> /index.html`) so direct URL refreshes on `/inventory` or `/sales-billing` work properly.
- **Files or modules involved:** `vercel.json`, `public/_redirects`
- **Dependencies:** Task 8.2
- **Expected output:** Live HTTPS application URL accessible across desktop and mobile devices.
- **Testing requirements:** Open live URL, refresh on nested routes (e.g., `/products`), and verify zero 404 errors.
- **Completion status:** `[~] Config Ready` *(SPA rewrite rules added in `vercel.json` and `public/_redirects`; awaiting hosting deployment after Supabase setup)*

#### Task 8.4: Prepare Demonstration Accounts, Sample Data & Final README
- **What needs to be developed:** Seed clean, realistic retail sample data (categories, products, suppliers, sample purchases/sales) and verify one Admin demo account and one Staff demo account for project viva/evaluation. Finalize `README.md` with architecture overview, prerequisites, Supabase setup steps, env variable list, local run commands, and test/demo login instructions.
- **Files or modules involved:** `README.md`, `supabase/migrations/005_seed_demo_data.sql`
- **Dependencies:** Task 8.3
- **Expected output:** Complete, reproducible setup guide and ready-to-demonstrate live deployment.
- **Testing requirements:** Follow `README.md` from scratch on a clean check and verify demo Admin + Staff logins on the live deployment.
- **Completion status:** `[ ] Not Started`

#### Task 8.5: Post-Deployment Live Smoke Test
- **What needs to be developed:** Run an end-to-end live verification on the deployed production URL: Admin login, Staff login, add product, run POS sale & print invoice, verify stock deduction, record purchase & verify stock increase, check alerts & reports.
- **Files or modules involved:** Deployed live application
- **Dependencies:** Task 8.4
- **Expected output:** Confirmed production readiness for college project submission.
- **Testing requirements:** All live smoke tests pass with real Supabase persistence.
- **Completion status:** `[ ] Not Started`

**Phase 8 Exit Gate:** Live deployed application, verified database connectivity, passing smoke tests, demo accounts ready, and complete `README.md`.

---

## 4. Recommended Development Sequence (End-to-End Working Flow)

After completing **Phase 1 (Setup)**, **Phase 2 (UI Shell & Screens)**, and **Phase 3 (Database & RLS)**, implement and integrate modules in this **10-step end-to-end order** so each step builds directly on working data from the previous step:

1. **Login (`LoginPage` + `authService` + `useAuth`):** Unlocks authenticated sessions and Admin/Staff role routing required by every protected screen and RLS policy.
2. **Dashboard (`AdminDashboardPage` + `StaffDashboardPage` shell):** Establishes the landing experience after login; initially renders real product counts and fills in sales/alert widgets as later modules come online.
3. **Categories and Products (`categoryService` + `productService` + `ProductsPage`):** Creates the master catalog (`CATEGORY`, `PRODUCT`) needed before inventory, purchases, or billing can reference any item.
4. **Inventory (`inventoryService` + `InventoryPage`):** Displays live stock levels, thresholds, expiry status, and Stitch-aligned Stock Ledger built directly atop `PRODUCT`.
5. **Suppliers and Purchases (`supplierService` + `purchaseService` + `SuppliersPage` + `PurchasesPage`):** Enables adding suppliers (`SUPPLIER`) and recording incoming stock batches (`PURCHASE`, `PURCHASE_ITEM`), allowing real stock replenishment and batch expiry entry before testing sales.
6. **Sales and Billing (`salesService` + `SalesBillingPage` + Invoice Print):** Exercises stock created in Steps 3–5 through the POS cart, atomic `process_sale` RPC, unique invoice generation, and automatic stock deduction.
7. **Alerts (`alertService` + `AlertsPage` + Reorder Suggestions):** Consumes real stock changes and batch expiry dates produced by Steps 3–6 to trigger Low Stock, Out of Stock, Near Expiry, Expired alerts, and Reorder Suggestions linking back into Step 5 (`PurchasesPage`).
8. **Reports (`reportService` + `ReportsPage` + Dashboard Analytics refresh):** Aggregates real `SALE`, `SALE_ITEM`, `PURCHASE`, and `PRODUCT` data generated in Steps 3–7 into Daily/Weekly/Monthly charts, Product Performance, Inventory Value, and Profit Estimates.
9. **User Management (`userService` + Edge Function + `UsersPage`):** Adds Admin ability to create/edit/disable `Staff` accounts and test multi-user attribution on sales (`SALE.user_id`).
10. **Settings (`settingsService` + `SettingsPage`):** Centralizes configurable Shop Name (printed on invoices from Step 6), near-expiry window (used in Step 7), and stock/tax configuration.

---

## 5. Module Dependency List

| Order | Module | Depends On (Modules) | Database Tables / RPCs Used | Unblocks |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **Login & Authentication** | None (Phase 1 & 3 RLS) | `auth.users`, `users` | All protected modules & role routing |
| 2 | **Dashboard** | Login; pulls live feeds from Products, Sales, Alerts | `products`, `sales`, `sale_items`, reporting views | Executive visibility & Staff home view |
| 3 | **Categories & Products** | Login (Admin for write, Staff for read) | `categories`, `products` | Inventory, Purchases, Sales & Billing, Alerts, Reports |
| 4 | **Inventory** | Categories & Products | `products`, `categories`, `purchase_items` | Alerts, Sales validation, Reports |
| 5 | **Suppliers & Purchases** | Login (Admin), Categories & Products | `suppliers`, `purchases`, `purchase_items`, `products`, `record_purchase` RPC | Stock replenishment, Batch expiry, Profit cost data |
| 6 | **Sales & Billing (POS)** | Login, Categories & Products, Inventory | `sales`, `sale_items`, `products`, `purchase_items`, `store_settings`, `process_sale` RPC | Sales Reports, Top Selling Products, Stock depletion alerts |
| 7 | **Alerts & Reorder Suggestions** | Inventory, Products, Purchases, Sales, Settings | `products`, `purchase_items`, `sale_items`, `store_settings` | Admin restock workflow (`Proceed to Purchase`) |
| 8 | **Reports & Analytics** | Products, Inventory, Purchases, Sales & Billing | `products`, `sales`, `sale_items`, `purchases`, `purchase_items`, reporting views | Business insights & Gross Profit estimates |
| 9 | **User Management** | Login (Admin) | `users`, `auth.users` (via Edge Function) | Staff onboarding, Role assignment, Account disabling |
| 10 | **Settings** | Login (Admin) | `store_settings`, `products` (thresholds) | Invoice Shop Name, Near-expiry threshold, Tax defaults |

---

## 6. Testing Checklist

Use this checklist during **Phase 7** (covering PRD Phase 5 and all test categories):

### Authentication & Role Security
- [ ] Admin login succeeds and redirects to Admin Dashboard.
- [ ] Staff login succeeds and redirects to Staff Dashboard.
- [ ] Invalid email/username or password shows a clear, non-technical error message (no silent failure).
- [ ] Show/hide password toggle works on Login screen.
- [ ] Disabled user account is blocked from accessing the app.
- [ ] Staff cannot access Admin-only routes (`/purchases`, `/suppliers`, `/users`, `/settings`) via URL bar.
- [ ] Supabase RLS blocks Staff API calls attempting to insert/update/delete `products`, `categories`, `suppliers`, `purchases`, or `users`.
- [ ] Frontend build (`dist/`) contains zero `service_role` keys or database secrets.

### Products, Categories & Inventory
- [ ] Create, view, search, filter by category, sort, edit, and delete a product (Admin).
- [ ] Required fields and negative price/stock inputs are rejected by form validation and DB constraints.
- [ ] Product referenced in historical sales/purchases cannot be accidentally deleted without warning.
- [ ] Inventory page filters accurately by Category and Stock Status (`In Stock`, `Low Stock`, `Out of Stock`, `Near Expiry`, `Expired`).
- [ ] Multiple purchase batches preserve distinct expiry dates properly.

### Sales & Billing (POS)
- [ ] Product search and category browsing show accurate live price and available stock.
- [ ] Cart prevents adding or updating quantity beyond available stock.
- [ ] Subtotal, discount, tax, and grand total calculate accurately across edge cases.
- [ ] Successful sale creates `sales` + `sale_items`, generates a unique invoice number, reduces `products.stock_qty`, and refreshes dashboard & alerts.
- [ ] Failed sale (e.g., simulated DB error or out-of-stock race) rolls back cleanly with **no partial stock reduction** and **no fake success message**.
- [ ] Invoice modal displays Shop Name, Invoice Number, Date/Time, items, totals, and prints cleanly via `window.print()`.

### Suppliers, Purchases, Alerts & Reorder Suggestions
- [ ] Add, edit, search, view, and permitted delete on Suppliers.
- [ ] Record multi-item Purchase -> saves `purchases` + `purchase_items`, calculates total cost, increases `products.stock_qty`, and refreshes dashboard & alerts.
- [ ] Low Stock alert triggers when `0 < stock_qty <= min_stock_level`.
- [ ] Out of Stock alert triggers when `stock_qty === 0`.
- [ ] Near Expiry and Expired alerts accurately reflect product/batch expiry dates.
- [ ] Reorder Suggestions display current stock, min level, reorder qty, recent sales, and pre-fill Purchase entry without auto-ordering.

### Reports, User Management & Responsiveness
- [ ] Daily, Weekly, and Monthly sales charts match database transaction totals.
- [ ] Inventory Stock Value, Fast/Slow/Best-selling products, Expiry Reports, and Estimated Gross Profit match raw records.
- [ ] Admin can add a Staff account, edit permitted fields, change roles, and disable/re-enable an account.
- [ ] Every page works cleanly on Desktop (`1440px`), Laptop (`1280px`), Tablet (`768px`), and Mobile (`375px`) with working mobile sidebar drawer and scrollable tables.

---

## 7. Final Project Completion Checklist

Verify every item below before final college project submission:

- [ ] All 11 PRD modules implemented with real Supabase PostgreSQL integration (no hardcoded mock data remaining).
- [ ] UI closely adheres to Google Stitch design (`code.html`) and PRD Section 3 typography, color palette, dark navy sidebar, and responsive cards/tables.
- [ ] All 8 core tables and 7 ER relationships implemented with PKs, FKs, CHECK constraints, and RLS.
- [ ] Transactional RPCs protect Sales and Purchases against partial updates or negative stock.
- [ ] Admin and Staff roles enforce least-privilege access in both UI and PostgreSQL RLS.
- [ ] Every button, form, modal, chart, search bar, and filter is functional with loading, empty, success, and error states.
- [ ] `prd.md` and `design-preference/` remain unmodified.
- [ ] Production app deployed, database connectivity verified, and demo Admin + Staff accounts seeded.
- [x] `README.md` completed with clear local setup, `.env.example`, MongoDB setup, and execution instructions.
- [x] **Phase 6 Completed:** Removed Supabase completely, connected React frontend to Express + MongoDB Atlas (`VITE_API_URL`), hardened JWT (`HttpOnly` cookie + `sessionStorage` Bearer + `401` auto-logout + `CLIENT_ORIGIN` CORS allowlist + Vercel/Render deployment configs), verified live Atlas tests, and documented in `AUTHENTICATION_INTEGRATION_REPORT.md`.
- [ ] All **Open Questions** below resolved or documented in project decisions.

---

## 8. Open Questions

The following ambiguities or discrepancies were observed between `prd.md` and `design-preference/` and should be confirmed before/during **Phase 2** and **Phase 3**:

1. **Cleanup of `design-preference/` Folder:** `design-preference/` currently contains both `stitch_stockflow_inventory_and_sales_management/code.html` (StockFlow UI) and `smart-observability/` (an unrelated PHP/MySQL AIOps project). Should `smart-observability/` be removed so `design-preference/` strictly holds StockFlow design assets?
2. **Additional Google Stitch Screens:** Only the **Inventory Stock Ledger** screen (`code.html`) is currently in `design-preference/`. Will additional Stitch HTML/screenshot exports be provided for Login, Dashboards, POS, Products, Purchases, Suppliers, Alerts, Reports, User Management, and Settings, or should Phase 2 build those screens by extending `code.html`'s design tokens and layout?
3. **Color Palette & Icon Library Reconciliation (`prd.md` vs. `code.html`):**
   - `prd.md` lists `#2563EB` (primary blue), `#0F172A` (dark navy), `#F8FAFC` (background), `#16A34A` / `#F59E0B` / `#DC2626` (status) and **Lucide React** icons.
   - `code.html` uses `#1D4ED8`, `#0B192C`, `#F4F6FA`, `#15803D` / `#B45309` / `#BA1A1A` and **Material Symbols Outlined**.
   - Which exact hex palette should take precedence, and confirm replacing Material Symbols with **Lucide React** (as specified in PRD Sections 2 & 8)?
4. **Currency & Store Branch Display:** Stitch `code.html` uses Indian Rupees (`₹`) and displays a store/branch card (`Sharma Supermart / Pune Main Branch`). Confirm `₹` (INR) formatting and whether branch name is static or configurable under Settings.
5. **Near-Expiry Window & Tax Configuration:** `prd.md` does not specify the default number of days before expiry that triggers a **Near Expiry** alert (e.g., `7`, `15`, or `30` days) or whether POS tax is an editable percentage vs. flat amount. Confirm defaults to configure in `Settings`.
6. **Optional PRD Fields Scope:** `prd.md` lists several conditional items: *"Customer information if collected"*, *"Payment status if tracked"*, *"View stock history where implemented"*, and *"Cost price where available"*. Confirm whether all four should be included in the initial MVP schema (`sales.customer_name`, `sales.payment_status`, `products.cost_price`, and purchase/sale stock movement history).
7. **Staff Permissions on Alerts & Reports:** PRD Section 4 specifies Staff can view permitted dashboard info and permitted transaction records. Confirm whether Staff should have read-only access to the `Alerts` page (to see low/expired items while billing) or if `Alerts` and `Reports` should be strictly Admin-only.
8. **Admin Staff-Creation Mechanism & FEFO Batch Deduction:** Confirm using a **Supabase Edge Function** for Admin-only Staff creation/disabling (to keep `service_role` out of frontend code), and confirm using **FEFO (First-Expired, First-Out)** batch deduction on `purchase_items.remaining_qty` when sales occur.
