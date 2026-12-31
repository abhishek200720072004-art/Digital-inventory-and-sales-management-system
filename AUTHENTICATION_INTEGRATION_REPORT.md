# AUTHENTICATION & FRONTEND–BACKEND INTEGRATION REPORT
# Digital Inventory and Sales Management System (StockFlow)

**Date:** 2026-12-29  
**Stack:** React + TypeScript + Vite + Tailwind CSS (Vercel) · Node.js + Express + Mongoose (Render) · MongoDB Atlas · JWT (`HttpOnly` Cookie + Session Bearer Auth)

---

## 1. Authentication Features Implemented

- **Admin & Staff Login (`POST /api/auth/login`):**
  - Accepts username or email (`identifier`) + password (`server/src/routes/authRoutes.js`).
  - Validates required fields (`400`), compares password hashes using `bcryptjs` (`401` on mismatch), and blocks disabled accounts with `isActive === false` (`403`).
  - Issues signed HS256 JWT (`expiresIn: '12h'` in `server/src/middleware/auth.js`) and sets an `HttpOnly` cookie (`stockflow_session`, `sameSite: 'none'`, `secure: true` in production; `sameSite: 'lax'` in local dev).
- **Logout (`POST /api/auth/logout`):**
  - Clears the `stockflow_session` `HttpOnly` cookie on the server (`authRoutes.js`), removes the tab-scoped token from `sessionStorage`, and clears in-memory React state in `AppStateContext.tsx`.
- **Session Restoration (`GET /api/auth/me`):**
  - On page refresh or app mount (`src/context/AppStateContext.tsx`), restores the authenticated profile via `GET /api/auth/me`, re-verifies active database status (`user.isActive`), and syncs all permitted collections.
- **Expired / Invalid Token Handling (`401`):**
  - `requireAuth` (`server/src/middleware/auth.js`) verifies the JWT signature, expiration, and current `User.isActive` record on every protected request.
  - Frontend `mongoRequest` (`src/lib/mongoApiClient.ts`) invokes the registered `onUnauthorizedHandler` on any `401` response from protected routes, immediately clearing stored session state and returning the user to `/login`.
- **Authorized User Registration (`POST /api/users`):**
  - Open self-registration is disabled. New Staff/Admin user creation is restricted strictly to authenticated Admins (`requireAuth, requireAdmin`) via `/api/users`.
- **Password & Secret Hygiene:**
  - All passwords are hashed with `bcryptjs` (`saltRounds: 10`) on the backend and stripped from every API response via `serializeUser()`.
  - `server/src/middleware/auth.js` refuses missing or placeholder `JWT_SECRET` values when `NODE_ENV === 'production'`.
  - `src/pages/LoginPage.tsx` contains no hardcoded passwords or demo credential autofill buttons.

### Token Storage Security Assessment (Vercel Frontend + Render Backend)
- Pure same-origin `HttpOnly` cookies cannot always be shared reliably between two separate public suffixes (`*.vercel.app` and `*.onrender.com`) on browsers with strict third-party cookie restrictions (e.g., Safari ITP).
- Therefore, the backend sets a secure `HttpOnly` `stockflow_session` cookie (`credentials: 'include'`) **and** the frontend stores the short-lived 12h JWT in `sessionStorage` (instead of `localStorage`), automatically purging any legacy `localStorage` key and clearing state immediately on logout or `401`.

---

## 2. Role-Based Access Control (Admin vs. Staff)

Enforced on **both** backend routes (`requireAuth` / `requireAdmin` in `server/src/middleware/auth.js`) and frontend routes (`ProtectedRoute` / `RoleGuard` in `src/components/layout/RoleGuard.tsx` & `src/App.tsx`):

| Module / Capability | Frontend Route | Admin | Staff | Backend Enforcement |
| :--- | :--- | :---: | :---: | :--- |
| Login / Session / Logout | `/login` | Yes | Yes | `POST /api/auth/login`, `/logout`, `GET /api/auth/me` |
| Admin Dashboard | `/admin/dashboard` | Yes | Blocked (`RoleGuard`) | All data loaded by role |
| Staff Dashboard | `/staff/dashboard` | Yes | Yes | Filtered sales (`userId` scoped) |
| Products (View/Search) | `/products` | Yes | Yes | `GET /api/products` (`requireAuth`) |
| Products (Add/Edit/Delete) | `/products` | Yes | Blocked (`UI` + `403`) | `requireAdmin` on `POST/PUT/DELETE` |
| Categories | `/categories` | Yes | Blocked (`RoleGuard` + `403`) | `requireAdmin` on `POST/PUT/DELETE` |
| Inventory & Batches/Movements | `/inventory` | Yes | Yes (View) | `GET /api/inventory/*` (`requireAuth`) |
| Sales & Billing (POS) | `/sales-billing` | Yes | Yes (Own sales) | `GET /api/sales` filters Staff by `userId` |
| Suppliers | `/suppliers` | Yes | Blocked (`RoleGuard` + `403`) | `supplierRoutes.use(requireAuth, requireAdmin)` |
| Purchases | `/purchases` | Yes | Blocked (`RoleGuard` + `403`) | `purchaseRoutes.use(requireAuth, requireAdmin)` |
| Alerts & Reorder Suggestions | `/alerts` | Yes | Yes | `requireAuth` (`alertRoutes.js`) |
| Reports & Sales Summary | `/reports` | Yes | Blocked (`RoleGuard` + `403`) | `reportRoutes.use(requireAuth, requireAdmin)` |
| User Management | `/users` | Yes | Blocked (`RoleGuard` + `403`) | `userRoutes.use(requireAuth, requireAdmin)` |
| Settings | `/settings` | Yes | Blocked (`RoleGuard` + `403`) | `PUT /api/settings` requires `requireAdmin` |

---

## 3. Connected API Endpoints & Frontend Pages

All 12 pages consume live state from `AppStateContext.tsx` backed by `src/services/mongoApi.ts` and `VITE_API_URL`:

1. **Login (`LoginPage.tsx`):** `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
2. **Dashboards (`AdminDashboardPage.tsx`, `StaffDashboardPage.tsx`):** Real KPIs (Total products, Total categories, Current stock units, Today's & Total sales/revenue, Low-stock, Near-expiry, Expired), dynamic Daily/Weekly/Monthly Recharts analytics, Recent transactions, Top selling products
3. **Products (`ProductsPage.tsx`):** `GET/POST/PUT/DELETE /api/products`
4. **Categories (`CategoriesPage.tsx`):** `GET/POST/PUT/DELETE /api/categories`
5. **Inventory (`InventoryPage.tsx`):** `GET /api/products`, `/api/inventory/batches`, `/api/inventory/movements`
6. **Sales & Billing (`SalesBillingPage.tsx`):** `GET/POST /api/sales` (atomic conditional stock deduction, multi-item rollback, FEFO batch consumption, `INV-YYYYMMDD-XXXX` generator)
7. **Purchases (`PurchasesPage.tsx`):** `GET/POST /api/purchases` (stock replenishment + batch expiry creation)
8. **Suppliers (`SuppliersPage.tsx`):** `GET/POST/PUT/DELETE /api/suppliers`
9. **Alerts (`AlertsPage.tsx`):** `GET /api/alerts/notifications`, `PATCH /api/alerts/notifications/:id/read`, `GET /api/alerts/reorder-suggestions`
10. **Reports (`ReportsPage.tsx`):** Dynamic period/date calculations + `GET /api/reports/sales-summary`
11. **User Management (`UsersPage.tsx`):** `GET/POST/PUT /api/users`, `PATCH /api/users/:id/toggle-status` (self-disable prevented)
12. **Settings (`SettingsPage.tsx`):** `GET/PUT /api/settings`

---

## 4. Verification Results

Executed after the final code changes:

- **Frontend TypeScript (`npm run typecheck`):** Passed (`tsc --noEmit`, `0` errors)
- **Frontend Unit & Auth/DOM Tests (`npm test` via `vitest run`):** **7/7 files, 19/19 tests passed**
  - `src/utils/__tests__/billing.test.ts` (3/3)
  - `src/utils/__tests__/stockStatus.test.ts` (2/2)
  - `src/utils/__tests__/validators.test.ts` (2/2)
  - `src/utils/__tests__/analytics.test.ts` (2/2)
  - `src/services/__tests__/mongoApi.test.ts` (3/3 — includes `sessionStorage`, `credentials: 'include'`, `mongoLogout`, and `401` handler clearing)
  - `src/pages/__tests__/mongoAuthFlow.test.tsx` (1/1 — login via `POST /api/auth/login`, live dashboard KPI totals, page refresh restoration via `GET /api/auth/me`, logout via `POST /api/auth/logout`)
  - `src/pages/__tests__/appFlows.test.tsx` (6/6 — all 12 page flows, validation, RBAC `RoleGuard`, responsive drawer)
- **Backend Syntax & Route/Cookie Unit Tests (`cd server && npm test`):** **6/6 tests passed** (`routes.unit.test.js` including `HttpOnly` cookie set/clear & cookie-only authentication)
- **Live MongoDB Atlas Integration (`server/tests/api.test.js` against `cluster0.5hhznxp.mongodb.net`):** **6/6 tests passed** (live DB seed, auth, RBAC, CRUD, atomic multi-item sale rollback, alerts, reports, users, settings; test DB dropped after run)
- **Frontend Security Scan:** `0` references to `supabase`, `JWT_SECRET`, or `MONGODB_URI` in `src/`, and `0` hardcoded credentials in `LoginPage.tsx`. *(Only `src/data/mockData.ts` contains offline Vitest fixture passwords used strictly when `VITE_API_URL` is absent in unit tests.)*

---

## 5. Deployment Configuration (Vercel + Render)

### Frontend on Vercel
- Configuration: [vercel.json](./vercel.json) handles React Router SPA rewrites (`/(.*) -> /index.html`).
- Set environment variable in Vercel Dashboard:
  - `VITE_API_URL=https://<your-render-backend>.onrender.com/api`

### Backend on Render
- Blueprint: [render.yaml](./render.yaml) configures `rootDir: server`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`, and `NODE_ENV=production`.
- Set secret environment variables in Render Dashboard:
  - `MONGODB_URI=<your-mongodb-atlas-uri>`
  - `JWT_SECRET=<strong-random-32+-char-secret>`
  - `CLIENT_ORIGIN=https://<your-vercel-app>.vercel.app,http://localhost:5173`
  - `PORT` is injected automatically by Render.

---

## 6. Known Issues / Operational Notes
1. Render free-tier web services sleep after 15 minutes of inactivity, so the first request after idle may take ~30–50 seconds before waking up.
2. Ensure your production Vercel domain (`https://...`) is included in Render's `CLIENT_ORIGIN` environment variable (without a trailing slash) or CORS will block browser requests.
