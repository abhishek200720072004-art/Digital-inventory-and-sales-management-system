-- ============================================================================
-- 001_schema.sql
-- Digital Inventory and Sales Management System (StockFlow)
-- Core ER Tables + Supporting Batch, Stock Movement, Notification & Settings
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. USER (linked 1:1 with Supabase auth.users; never stores plain-text passwords)
CREATE TABLE IF NOT EXISTS public.users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  username TEXT NOT NULL UNIQUE CHECK (char_length(trim(username)) > 0),
  email TEXT NOT NULL UNIQUE CHECK (char_length(trim(email)) > 0),
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CATEGORY
CREATE TABLE IF NOT EXISTS public.categories (
  category_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_name TEXT NOT NULL UNIQUE CHECK (char_length(trim(category_name)) > 0),
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. PRODUCT
CREATE TABLE IF NOT EXISTS public.products (
  product_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE CHECK (char_length(trim(sku)) > 0),
  category_id UUID NOT NULL REFERENCES public.categories(category_id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL CHECK (char_length(trim(product_name)) > 0),
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  min_stock_level INTEGER NOT NULL DEFAULT 10 CHECK (min_stock_level >= 0),
  reorder_qty INTEGER NOT NULL DEFAULT 25 CHECK (reorder_qty >= 0),
  expiry_date DATE NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. SALE
CREATE SEQUENCE IF NOT EXISTS public.sale_bill_seq START 1;

CREATE TABLE IF NOT EXISTS public.sales (
  sale_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT,
  bill_number TEXT NOT NULL UNIQUE CHECK (char_length(trim(bill_number)) > 0),
  sale_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  customer_name TEXT NOT NULL DEFAULT 'Walk-in Customer',
  customer_phone TEXT NULL,
  payment_status TEXT NOT NULL DEFAULT 'Paid' CHECK (payment_status IN ('Paid', 'Pending', 'Partial')),
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
  discount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  tax NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (tax >= 0),
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. SALE_ITEM
CREATE TABLE IF NOT EXISTS public.sale_items (
  sale_item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID NOT NULL REFERENCES public.sales(sale_id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(product_id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  cost_price_snapshot NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (cost_price_snapshot >= 0)
);

-- 6. SUPPLIER
CREATE TABLE IF NOT EXISTS public.suppliers (
  supplier_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_name TEXT NOT NULL CHECK (char_length(trim(supplier_name)) > 0),
  phone TEXT NOT NULL CHECK (char_length(trim(phone)) >= 7),
  address TEXT NOT NULL CHECK (char_length(trim(address)) > 0),
  email TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. PURCHASE
CREATE TABLE IF NOT EXISTS public.purchases (
  purchase_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID NOT NULL REFERENCES public.suppliers(supplier_id) ON DELETE RESTRICT,
  created_by UUID NULL REFERENCES public.users(user_id) ON DELETE SET NULL,
  purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
  total_cost NUMERIC(12, 2) NOT NULL CHECK (total_cost >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. PURCHASE_ITEM
CREATE TABLE IF NOT EXISTS public.purchase_items (
  purchase_item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id UUID NOT NULL REFERENCES public.purchases(purchase_id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(product_id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  cost_price NUMERIC(12, 2) NOT NULL CHECK (cost_price >= 0),
  expiry_date DATE NULL
);

-- Supporting Table: PRODUCT_BATCH (retains distinct expiry dates per purchase batch)
CREATE TABLE IF NOT EXISTS public.product_batches (
  batch_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(product_id) ON DELETE CASCADE,
  purchase_item_id UUID NULL REFERENCES public.purchase_items(purchase_item_id) ON DELETE SET NULL,
  initial_qty INTEGER NOT NULL CHECK (initial_qty > 0),
  remaining_qty INTEGER NOT NULL CHECK (remaining_qty >= 0),
  cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  expiry_date DATE NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Supporting Table: STOCK_MOVEMENT (audit log of stock-in & stock-out)
CREATE TABLE IF NOT EXISTS public.stock_movements (
  movement_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(product_id) ON DELETE RESTRICT,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('Sale', 'Purchase', 'Adjustment')),
  reference TEXT NOT NULL,
  quantity_change INTEGER NOT NULL CHECK (quantity_change <> 0),
  created_by UUID NULL REFERENCES public.users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Supporting Table: NOTIFICATION (low stock, out of stock, near expiry, expired alerts)
CREATE TABLE IF NOT EXISTS public.notifications (
  notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(product_id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('Out of Stock', 'Low Stock', 'Near Expiry', 'Expired')),
  severity TEXT NOT NULL CHECK (severity IN ('danger', 'warning')),
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ NULL
);

-- Supporting Table: STORE_SETTINGS (singleton row for shop metadata & thresholds)
CREATE TABLE IF NOT EXISTS public.store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  shop_name TEXT NOT NULL DEFAULT 'Sharma Supermart',
  branch_name TEXT NOT NULL DEFAULT 'Pune Main Branch',
  shop_address TEXT NOT NULL DEFAULT 'Shop 12, MG Road, Camp, Pune 411001',
  shop_phone TEXT NOT NULL DEFAULT '+91 98230 45120',
  near_expiry_days INTEGER NOT NULL DEFAULT 15 CHECK (near_expiry_days >= 0),
  default_tax_percent NUMERIC(5, 2) NOT NULL DEFAULT 5.00 CHECK (default_tax_percent >= 0),
  currency_symbol TEXT NOT NULL DEFAULT '₹',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Triggers for updated_at
DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON public.suppliers;
CREATE TRIGGER trg_suppliers_updated_at
  BEFORE UPDATE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_settings_updated_at ON public.store_settings;
CREATE TRIGGER trg_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Indexes for fast searching, filtering, and analytics
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_name ON public.products(product_name);
CREATE INDEX IF NOT EXISTS idx_products_expiry_date ON public.products(expiry_date);
CREATE INDEX IF NOT EXISTS idx_sales_user_id ON public.sales(user_id);
CREATE INDEX IF NOT EXISTS idx_sales_date ON public.sales(sale_date DESC);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON public.sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_product_id ON public.sale_items(product_id);
CREATE INDEX IF NOT EXISTS idx_purchases_supplier_id ON public.purchases(supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchases_date ON public.purchases(purchase_date DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_items_purchase_id ON public.purchase_items(purchase_id);
CREATE INDEX IF NOT EXISTS idx_purchase_items_product_id ON public.purchase_items(product_id);
CREATE INDEX IF NOT EXISTS idx_product_batches_fefo ON public.product_batches(product_id, expiry_date ASC NULLS LAST) WHERE remaining_qty > 0;
CREATE INDEX IF NOT EXISTS idx_stock_movements_created ON public.stock_movements(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_active ON public.notifications(is_resolved, is_read, created_at DESC);
