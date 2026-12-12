-- ============================================================================
-- 002_rls_policies.sql
-- Role-Based Row Level Security (Admin vs Staff)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE user_id = auth.uid() AND is_active = TRUE;
$$;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE user_id = auth.uid() AND is_active = TRUE
  );
$$;

-- Enable RLS on every table
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- USERS
DROP POLICY IF EXISTS users_select_policy ON public.users;
CREATE POLICY users_select_policy ON public.users
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.current_user_role() = 'admin');

DROP POLICY IF EXISTS users_update_admin ON public.users;
CREATE POLICY users_update_admin ON public.users
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- CATEGORIES
DROP POLICY IF EXISTS categories_select_active ON public.categories;
CREATE POLICY categories_select_active ON public.categories
  FOR SELECT TO authenticated
  USING (public.is_active_user());

DROP POLICY IF EXISTS categories_admin_write ON public.categories;
CREATE POLICY categories_admin_write ON public.categories
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- PRODUCTS
DROP POLICY IF EXISTS products_select_active ON public.products;
CREATE POLICY products_select_active ON public.products
  FOR SELECT TO authenticated
  USING (public.is_active_user());

DROP POLICY IF EXISTS products_admin_write ON public.products;
CREATE POLICY products_admin_write ON public.products
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- PRODUCT BATCHES
DROP POLICY IF EXISTS batches_select_active ON public.product_batches;
CREATE POLICY batches_select_active ON public.product_batches
  FOR SELECT TO authenticated
  USING (public.is_active_user());

DROP POLICY IF EXISTS batches_admin_write ON public.product_batches;
CREATE POLICY batches_admin_write ON public.product_batches
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- SUPPLIERS (Admin only)
DROP POLICY IF EXISTS suppliers_admin_all ON public.suppliers;
CREATE POLICY suppliers_admin_all ON public.suppliers
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- PURCHASES & PURCHASE ITEMS (Admin only)
DROP POLICY IF EXISTS purchases_admin_all ON public.purchases;
CREATE POLICY purchases_admin_all ON public.purchases
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS purchase_items_admin_all ON public.purchase_items;
CREATE POLICY purchase_items_admin_all ON public.purchase_items
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- SALES & SALE ITEMS (Admin reads all; Staff reads own records; writes go through process_sale RPC)
DROP POLICY IF EXISTS sales_select_policy ON public.sales;
CREATE POLICY sales_select_policy ON public.sales
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'admin'
    OR (public.is_active_user() AND user_id = auth.uid())
  );

DROP POLICY IF EXISTS sale_items_select_policy ON public.sale_items;
CREATE POLICY sale_items_select_policy ON public.sale_items
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.sales s
      WHERE s.sale_id = sale_items.sale_id AND s.user_id = auth.uid()
    )
  );

-- STOCK MOVEMENTS (Admin reads all; Staff can read movements)
DROP POLICY IF EXISTS stock_movements_select_active ON public.stock_movements;
CREATE POLICY stock_movements_select_active ON public.stock_movements
  FOR SELECT TO authenticated
  USING (public.is_active_user());

-- NOTIFICATIONS (Active users read; Admin manages)
DROP POLICY IF EXISTS notifications_select_active ON public.notifications;
CREATE POLICY notifications_select_active ON public.notifications
  FOR SELECT TO authenticated
  USING (public.is_active_user());

DROP POLICY IF EXISTS notifications_admin_write ON public.notifications;
CREATE POLICY notifications_admin_write ON public.notifications
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- STORE SETTINGS (Active users read shop name/tax; Admin writes)
DROP POLICY IF EXISTS settings_select_active ON public.store_settings;
CREATE POLICY settings_select_active ON public.store_settings
  FOR SELECT TO authenticated
  USING (public.is_active_user());

DROP POLICY IF EXISTS settings_admin_write ON public.store_settings;
CREATE POLICY settings_admin_write ON public.store_settings
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');
